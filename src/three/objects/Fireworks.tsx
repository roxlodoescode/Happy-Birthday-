import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial, Sprite, Vector3 } from "three";
import { audio } from "../../audio/AudioEngine";
import { useStore } from "../../state/store";
import { glowTexture } from "../textures";
import { useDispose } from "../useDispose";

const PALETTES: [string, string][] = [
  ["#ff4d6d", "#ffd166"],
  ["#4cc9f0", "#ffffff"],
  ["#80ed99", "#ffd166"],
  ["#c77dff", "#ff70a6"],
  ["#ffd166", "#ff7b00"],
  ["#ff2e2e", "#3dff8f"],
];

const RISE = 0.75;
const TRAIL = 3;

const vertex = /* glsl */ `
  uniform float uTime, uStart, uScale, uRadius, uGravity, uSize;
  uniform vec3 uOrigin, uColorA, uColorB;
  attribute vec3 aDir;
  attribute vec2 aRand;
  varying vec3 vColor;
  varying float vA;
  void main() {
    float t = uTime - uStart - aRand.y;
    float life = 1.9 + aRand.x * 0.9;
    vec3 p = uOrigin + aDir * uRadius * (1.0 - exp(-2.7 * max(t, 0.0)));
    p.y -= uGravity * t * t;
    float alive = step(0.0, t) * (1.0 - smoothstep(life * 0.5, life, t));
    float flicker = t > life * 0.55 ? 0.55 + 0.45 * sin(uTime * 36.0 + aRand.x * 90.0) : 1.0;
    vA = alive * flicker * (1.0 - aRand.y * 6.0);
    vColor = mix(vec3(1.0), mix(uColorA, uColorB, step(0.68, aRand.x)), smoothstep(0.0, 0.22, t));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (1.0 - aRand.y * 5.0) * (1.0 - 0.45 * clamp(t / life, 0.0, 1.0)) * projectionMatrix[1][1] * uScale / -mv.z;
    if (vA <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * 2.4, a * vA);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

type Shape = "sphere" | "ring" | "heart" | "star" | "double";

function fillDirections(arr: Float32Array, n: number, shape: Shape) {
  const tilt = (Math.random() - 0.5) * 1.1;
  const spin = (Math.random() - 0.5) * 0.6;
  for (let i = 0; i < n; i++) {
    let x = 0,
      y = 0,
      z = 0;
    const t = (i / n) * Math.PI * 2;
    if (shape === "sphere" || shape === "double") {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const r = shape === "double" && i % 2 ? 0.52 : 0.85 + Math.random() * 0.15;
      [x, y, z] = [s * Math.cos(th) * r, u * r, s * Math.sin(th) * r];
    } else if (shape === "ring") {
      const r = i % 5 === 0 ? Math.random() * 0.5 : 1;
      [x, y, z] = [Math.cos(t) * r, Math.sin(t) * r * Math.cos(tilt), Math.sin(t) * r * Math.sin(tilt)];
    } else if (shape === "heart") {
      x = Math.pow(Math.sin(t), 3);
      y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
      z = x * spin;
    } else {
      const k = (i / n) * 10;
      const a0 = (Math.floor(k) / 10) * Math.PI * 2 + Math.PI / 2;
      const a1 = ((Math.floor(k) + 1) / 10) * Math.PI * 2 + Math.PI / 2;
      const r0 = Math.floor(k) % 2 ? 0.45 : 1.05;
      const r1 = Math.floor(k) % 2 ? 1.05 : 0.45;
      const f = k % 1;
      x = Math.cos(a0) * r0 * (1 - f) + Math.cos(a1) * r1 * f;
      y = Math.sin(a0) * r0 * (1 - f) + Math.sin(a1) * r1 * f;
      z = x * spin;
    }
    for (let k = 0; k < TRAIL; k++) arr.set([x, y, z], (i * TRAIL + k) * 3);
  }
}

interface Props {
  active: boolean;
  area?: { x: [number, number]; y: [number, number]; z: [number, number] };
  every?: [number, number];
  sound?: boolean;
  radius?: number;
}

export function Fireworks({ active, area = { x: [-24, 24], y: [16, 30], z: [-36, -16] }, every = [0.35, 0.85], sound = true, radius = 7 }: Props) {
  const low = useStore((s) => s.quality === "low");
  const slots = low ? 5 : 8;
  const sparks = low ? 110 : 190;

  const bursts = useMemo(
    () =>
      Array.from({ length: slots }, () => {
        const geometry = new BufferGeometry();
        const total = sparks * TRAIL;
        geometry.setAttribute("position", new BufferAttribute(new Float32Array(total * 3), 3));
        geometry.setAttribute("aDir", new BufferAttribute(new Float32Array(total * 3), 3));
        const rand = new Float32Array(total * 2);
        for (let i = 0; i < sparks; i++) {
          const r = Math.random();
          for (let k = 0; k < TRAIL; k++) rand.set([r, k * 0.045], (i * TRAIL + k) * 2);
        }
        geometry.setAttribute("aRand", new BufferAttribute(rand, 2));
        const material = new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          uniforms: {
            uTime: { value: 0 },
            uStart: { value: -100 },
            uScale: { value: 500 },
            uRadius: { value: radius },
            uGravity: { value: 0.75 },
            uSize: { value: 0.55 },
            uOrigin: { value: new Vector3() },
            uColorA: { value: new Color() },
            uColorB: { value: new Color() },
          },
          vertexShader: vertex,
          fragmentShader: fragment,
        });
        return { geometry, material, rocket: null as Sprite | null, flash: null as Sprite | null };
      }),
    [slots, sparks, radius],
  );

  useEffect(
    () => () =>
      bursts.forEach((b) => {
        b.geometry.dispose();
        b.material.dispose();
      }),
    [bursts],
  );

  const next = useRef(0);
  const lastSound = useRef(0);
  const count = useRef(0);

  useFrame(({ clock, gl }) => {
    const now = clock.elapsedTime;
    if (active && now >= next.current) {
      let slot = bursts[0];
      for (const b of bursts) if (b.material.uniforms.uStart.value < slot.material.uniforms.uStart.value) slot = b;
      const u = slot.material.uniforms;
      if (now - u.uStart.value > 2.4) {
        const rand = (a: [number, number]) => a[0] + Math.random() * (a[1] - a[0]);
        u.uOrigin.value.set(rand(area.x), rand(area.y), rand(area.z));
        const [a, b] = PALETTES[count.current % PALETTES.length];
        u.uColorA.value.set(a);
        u.uColorB.value.set(b);
        const shapes: Shape[] = ["sphere", "double", "ring", "sphere", "heart", "sphere", "star"];
        const shape = shapes[count.current % shapes.length];
        u.uRadius.value = radius * (0.7 + Math.random() * 0.5) * (shape === "heart" || shape === "star" ? 0.8 : 1);
        u.uGravity.value = shape === "heart" || shape === "star" ? 0.35 : 0.8;
        const dirs = slot.geometry.getAttribute("aDir") as BufferAttribute;
        fillDirections(dirs.array as Float32Array, sparks, shape);
        dirs.needsUpdate = true;
        u.uStart.value = now + RISE;
        count.current++;
        if (sound && now - lastSound.current > 1.3) {
          lastSound.current = now;
          void audio.sfx("firework", 0.55 + Math.random() * 0.45, 0.85 + Math.random() * 0.35);
        }
      }
      next.current = now + every[0] + Math.random() * (every[1] - every[0]);
    }

    for (const b of bursts) {
      const u = b.material.uniforms;
      u.uTime.value = now;
      u.uScale.value = gl.domElement.height * 0.5;
      const origin = u.uOrigin.value as Vector3;
      const rising = now - (u.uStart.value - RISE);
      if (b.rocket) {
        b.rocket.visible = rising > 0 && rising < RISE;
        if (b.rocket.visible) {
          const k = 1 - Math.pow(1 - rising / RISE, 2);
          b.rocket.position.set(origin.x + Math.sin(rising * 18) * 0.12, k * origin.y, origin.z);
        }
      }
      if (b.flash) {
        const f = now - u.uStart.value;
        b.flash.visible = f >= 0 && f < 0.45;
        if (b.flash.visible) {
          b.flash.position.copy(origin);
          b.flash.scale.setScalar(radius * (1 + f * 3));
          b.flash.material.opacity = 0.7 * (1 - f / 0.45);
          b.flash.material.color.copy(u.uColorA.value);
        }
      }
    }
  });

  return (
    <group>
      {bursts.map((b, i) => (
        <group key={i}>
          <points geometry={b.geometry} material={b.material} frustumCulled={false} />
          <sprite ref={(s) => void (b.rocket = s)} scale={[0.9, 1.6, 1]} visible={false}>
            <spriteMaterial map={glowTexture()} color="#ffd9a0" blending={AdditiveBlending} depthWrite={false} transparent />
          </sprite>
          <sprite ref={(s) => void (b.flash = s)} visible={false}>
            <spriteMaterial map={glowTexture()} blending={AdditiveBlending} depthWrite={false} transparent />
          </sprite>
        </group>
      ))}
    </group>
  );
}

// ─── Words written in fireworks ────────────────────────────────────────────

function sampleText(text: string, max: number) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 220;
  const ctx = c.getContext("2d")!;
  ctx.font = "700 170px Fredoka, 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(text, 320, 116, 620);
  const data = ctx.getImageData(0, 0, 640, 220).data;
  const pts: [number, number][] = [];
  for (let y = 0; y < 220; y += 5) {
    for (let x = 0; x < 640; x += 5) {
      if (data[(y * 640 + x) * 4 + 3] > 140) pts.push([(x - 320) / 600, -(y - 110) / 600]);
    }
  }
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  return pts.slice(0, max);
}

const wordVertex = /* glsl */ `
  uniform float uTime, uStart, uScale, uWidth, uSize;
  uniform vec3 uOrigin;
  attribute vec3 aRand;
  varying vec3 vColor;
  varying float vA;
  void main() {
    float t = uTime - uStart;
    float k = 1.0 - exp(-4.0 * max(t, 0.0));
    vec3 p = uOrigin + position * uWidth * k;
    p += (aRand - 0.5) * 0.5 * k;
    float fall = max(t - 3.6, 0.0);
    p.y -= fall * fall * (0.5 + aRand.x);
    p.x += sin(t * 2.0 + aRand.y * 10.0) * 0.08 * fall;
    vA = step(0.0, t) * (1.0 - smoothstep(4.2, 5.8, t)) * (0.75 + 0.25 * sin(uTime * 14.0 + aRand.z * 40.0));
    vColor = mix(vec3(1.0, 0.78, 0.25), vec3(1.0, 0.35, 0.62), smoothstep(-0.4, 0.4, position.x));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.7 + aRand.x * 0.6) * projectionMatrix[1][1] * uScale / -mv.z;
    if (vA <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

/** Fires each time `trigger` changes, then repeats every `repeat` seconds */
export function TextBurst({ trigger, text, position, width, repeat = 9 }: { trigger: number; text: string; position: [number, number, number]; width: number; repeat?: number }) {
  const low = useStore((s) => s.quality === "low");
  const geometry = useMemo(() => {
    const pts = sampleText(text, low ? 500 : 900);
    const pos = new Float32Array(pts.length * 3);
    const rand = new Float32Array(pts.length * 3);
    pts.forEach(([x, y], i) => {
      pos.set([x, y, 0], i * 3);
      rand.set([Math.random(), Math.random(), Math.random()], i * 3);
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aRand", new BufferAttribute(rand, 3));
    return g;
  }, [text, low]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uStart: { value: -100 },
          uScale: { value: 500 },
          uWidth: { value: width },
          uSize: { value: 0.5 },
          uOrigin: { value: new Vector3() },
        },
        vertexShader: wordVertex,
        fragmentShader: fragment,
      }),
    [],
  );
  const pending = useRef(false);
  useDispose(geometry, material);

  useEffect(() => {
    if (!trigger) return;
    pending.current = true;
    const id = setInterval(() => (pending.current = true), repeat * 1000);
    return () => clearInterval(id);
  }, [trigger, repeat]);

  useFrame(({ clock, gl }) => {
    const u = material.uniforms;
    u.uTime.value = clock.elapsedTime;
    u.uScale.value = gl.domElement.height * 0.5;
    u.uWidth.value = width;
    u.uOrigin.value.set(...position);
    if (pending.current) {
      pending.current = false;
      u.uStart.value = clock.elapsedTime;
      void audio.sfx("firework", 0.9, 0.9);
    }
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
