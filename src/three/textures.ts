/** Procedural canvas textures — no image downloads needed */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { cached, rng } from "./utils";

function canvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export const glowTexture = () =>
  cached("tex:glow", () =>
    canvas(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.18, "rgba(255,255,255,0.65)");
      g.addColorStop(0.45, "rgba(255,255,255,0.18)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }),
  );

export const snowflakeTexture = () =>
  cached("tex:flake", () =>
    canvas(128, 128, (ctx) => {
      ctx.translate(64, 64);
      ctx.strokeStyle = "white";
      ctx.lineCap = "round";
      ctx.shadowColor = "white";
      ctx.shadowBlur = 8;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -52);
        ctx.stroke();
        ctx.lineWidth = 3.5;
        for (const [y, l] of [
          [-24, 14],
          [-38, 9],
        ]) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(l, y - l);
          ctx.moveTo(0, y);
          ctx.lineTo(-l, y - l);
          ctx.stroke();
        }
      }
    }),
  );

export const woodTexture = () =>
  cached("tex:wood", () => {
    const tex = canvas(512, 512, (ctx) => {
      const r = rng(11);
      const planks = 8;
      const pw = 512 / planks;
      for (let i = 0; i < planks; i++) {
        const light = 26 + r() * 9;
        ctx.fillStyle = `hsl(${20 + r() * 8}, 48%, ${light}%)`;
        ctx.fillRect(i * pw, 0, pw, 512);
        for (let k = 0; k < 40; k++) {
          ctx.strokeStyle = `hsla(20, 40%, ${light - 9}%, ${0.25 + r() * 0.3})`;
          ctx.lineWidth = 0.6 + r() * 1.2;
          const x = i * pw + r() * pw;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.bezierCurveTo(x + r() * 8 - 4, 170, x + r() * 8 - 4, 340, x + r() * 6 - 3, 512);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(i * pw, 0, 2.5, 512);
        ctx.fillRect(i * pw, (i * 197) % 512, pw, 2.5);
      }
    });
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  });

export const wallpaperTexture = () =>
  cached("tex:wallpaper", () => {
    const tex = canvas(256, 256, (ctx) => {
      ctx.fillStyle = "#1f5446";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "rgba(255,255,255,0.045)";
      for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 30, 256);
      ctx.fillStyle = "rgba(255, 209, 102, 0.55)";
      const star = (x: number, y: number, s: number) => {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const rr = i % 2 ? s * 0.35 : s;
          ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx.fill();
      };
      star(48, 64, 9);
      star(176, 192, 9);
      star(112, 160, 4);
      star(240, 32, 4);
    });
    tex.wrapS = tex.wrapT = RepeatWrapping;
    return tex;
  });

export const rugTexture = () =>
  cached("tex:rug", () =>
    canvas(512, 512, (ctx) => {
      const rings: [number, string][] = [
        [256, "#8f1d2c"],
        [232, "#f4e1c1"],
        [214, "#1d6b57"],
        [188, "#8f1d2c"],
        [130, "#c0392b"],
        [78, "#f4e1c1"],
        [62, "#8f1d2c"],
      ];
      for (const [radius, color] of rings) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(256, 256, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f4e1c1";
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rr = i % 2 ? 20 : 52;
        ctx.lineTo(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr);
      }
      ctx.fill();
    }),
  );
