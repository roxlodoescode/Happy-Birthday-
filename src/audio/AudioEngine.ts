import { Howl, Howler } from "howler";
import SynthWorker from "./synth/render.worker?worker&inline";
import type { Rendered } from "./synth/dsp";
import type { SfxName } from "../data/dialogues";
import type { SceneId } from "../data/scenes";
import {
  CROSSFADE_SECONDS,
  DEFAULT_VOLUME,
  MUSIC,
  SFX_FILES,
  SFX_VOLUME,
  type AmbienceId,
} from "../data/music";

interface Playing {
  stop: (fade: number) => void;
  setVolume: (v: number) => void;
}

/**
 * Howler owns the AudioContext, master volume and mute. Music comes from
 * custom files (Howl) or the built-in synth (rendered in a worker).
 */
class AudioEngine {
  private renders = new Map<string, Promise<Rendered | null>>();
  private buffers = new Map<string, AudioBuffer>();
  private pending = new Map<string, (r: Rendered | null) => void>();
  private fileSfx = new Map<string, Howl>();
  private worker: Worker | null = null;
  private workerBroken = false;
  private unlocked = false;
  private volume = DEFAULT_VOLUME;
  private muted = false;
  private music: Playing | null = null;
  private musicScene: SceneId | null = null;
  private ambience: Playing | null = null;
  private ambienceId: AmbienceId | null = null;
  private token = 0;

  constructor() {
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (!this.unlocked || !Howler.ctx) return;
        if (document.hidden) void Howler.ctx.suspend();
        else void Howler.ctx.resume();
      });
    }
  }

  private renderOnMain(key: string): Promise<Rendered | null> {
    return new Promise((resolve) => {
      setTimeout(() => {
        import("./synth/render")
          .then((m) => resolve(m.renderByKey(key)))
          .catch(() => resolve(null));
      }, 30);
    });
  }

  private getWorker() {
    if (this.worker || this.workerBroken) return this.worker;
    try {
      const w = new SynthWorker();
      w.onmessage = (e: MessageEvent) => {
        const { key, left, right, sampleRate, error } = e.data;
        const resolve = this.pending.get(key);
        this.pending.delete(key);
        resolve?.(error ? null : { left, right, sampleRate });
      };
      w.onerror = () => {
        this.workerBroken = true;
        this.worker = null;
        const waiting = [...this.pending];
        this.pending.clear();
        waiting.forEach(([key, resolve]) => void this.renderOnMain(key).then(resolve));
      };
      this.worker = w;
    } catch {
      this.workerBroken = true;
    }
    return this.worker;
  }

  /** Synthesise (or return the cached) raw audio for a key */
  render(key: string): Promise<Rendered | null> {
    if (this.buffers.has(key)) return Promise.resolve(null);
    let job = this.renders.get(key);
    if (!job) {
      const w = this.getWorker();
      job = w
        ? new Promise<Rendered | null>((resolve) => {
            this.pending.set(key, resolve);
            w.postMessage({ key });
          })
        : this.renderOnMain(key);
      this.renders.set(key, job);
    }
    return job;
  }

  async prepare(keys: string[], onProgress?: (done: number, total: number) => void) {
    let done = 0;
    await Promise.all(keys.map((k) => this.render(k).then(() => onProgress?.(++done, keys.length))));
  }

  private async buffer(key: string) {
    const cached = this.buffers.get(key);
    if (cached) return cached;
    const data = await this.render(key);
    const again = this.buffers.get(key);
    if (again) return again;
    if (!data || !Howler.ctx) return null;
    const buf = Howler.ctx.createBuffer(2, data.left.length, data.sampleRate);
    buf.getChannelData(0).set(data.left);
    buf.getChannelData(1).set(data.right);
    this.buffers.set(key, buf);
    this.renders.delete(key);
    return buf;
  }

  /** Must be called from a user gesture (browser autoplay policy) */
  unlock() {
    if (!this.unlocked) {
      Howler.autoSuspend = false;
      Howler.volume(this.volume);
      Howler.mute(this.muted);
      this.unlocked = true;
    }
    const ctx = Howler.ctx;
    if (!ctx) return;
    if (ctx.state !== "running") void ctx.resume();
    const silent = ctx.createBufferSource();
    silent.buffer = ctx.createBuffer(1, 1, 22050);
    silent.connect(ctx.destination);
    silent.start(0);
  }

  private playBuffer(buffer: AudioBuffer, volume: number, fade: number): Playing {
    const ctx = Howler.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + fade);
    src.connect(gain);
    gain.connect(Howler.masterGain);
    src.start(t);
    const ramp = (v: number, seconds: number) => {
      const now = ctx.currentTime;
      const current = gain.gain.value;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(current, now);
      gain.gain.linearRampToValueAtTime(v, now + seconds);
    };
    return {
      stop: (f) => {
        ramp(0, f);
        src.stop(ctx.currentTime + f + 0.05);
      },
      setVolume: (v) => ramp(v, 1),
    };
  }

  private playFile(src: string, volume: number): Promise<Playing | null> {
    return new Promise((resolve) => {
      const howl = new Howl({
        src: [src],
        loop: true,
        volume: 0,
        onload: () => {
          howl.play();
          howl.fade(0, volume, CROSSFADE_SECONDS * 1000);
          resolve({
            stop: (f) => {
              howl.fade(howl.volume(), 0, f * 1000);
              setTimeout(() => howl.unload(), f * 1000 + 100);
            },
            setVolume: (v) => howl.fade(howl.volume(), v, 1000),
          });
        },
        onloaderror: () => {
          console.warn(`[audio] could not load "${src}" — using the built-in music instead`);
          resolve(null);
        },
      });
    });
  }

  private async setAmbience(id: AmbienceId | null, volume: number) {
    if (id === this.ambienceId) {
      this.ambience?.setVolume(volume);
      return;
    }
    this.ambienceId = id;
    this.ambience?.stop(CROSSFADE_SECONDS);
    this.ambience = null;
    if (!id) return;
    const buf = await this.buffer(`amb:${id}`);
    if (buf && this.ambienceId === id && !this.ambience) this.ambience = this.playBuffer(buf, volume, CROSSFADE_SECONDS);
  }

  /** Cross-fade to a scene's soundtrack */
  async playScene(id: SceneId) {
    if (!this.unlocked || this.musicScene === id) return;
    this.musicScene = id;
    const token = ++this.token;
    const cfg = MUSIC[id];
    void this.setAmbience(cfg.ambience ?? null, cfg.ambienceVolume ?? 0.3);
    let next: Playing | null = cfg.src ? await this.playFile(cfg.src, cfg.volume) : null;
    if (!next) {
      const buf = await this.buffer(`music:${id}`);
      if (token !== this.token || !buf) return;
      next = this.playBuffer(buf, cfg.volume, CROSSFADE_SECONDS);
    }
    if (token !== this.token) {
      next.stop(0.1);
      return;
    }
    this.music?.stop(CROSSFADE_SECONDS);
    this.music = next;
  }

  async sfx(name: SfxName, volume = 1, rate = 1) {
    if (!this.unlocked || this.muted) return;
    const file = SFX_FILES[name];
    if (file) {
      let howl = this.fileSfx.get(name);
      if (!howl) {
        howl = new Howl({ src: [file] });
        this.fileSfx.set(name, howl);
      }
      const id = howl.play();
      howl.volume(SFX_VOLUME[name] * volume, id);
      howl.rate(rate, id);
      return;
    }
    const buf = await this.buffer(`sfx:${name}`);
    if (!buf) return;
    const src = Howler.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const gain = Howler.ctx.createGain();
    gain.gain.value = SFX_VOLUME[name] * volume;
    src.connect(gain);
    gain.connect(Howler.masterGain);
    src.start();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.unlocked) Howler.volume(v);
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.unlocked) Howler.mute(m);
  }
}

export const audio = new AudioEngine();
