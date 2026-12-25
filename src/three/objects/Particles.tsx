import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Texture,
  Vector3,
} from "three";
import { useStore } from "../../state/store";
import { snowflakeTexture } from "../textures";
import { useDispose } from "../useDispose";
import { rng } from "../utils";

type V3 = [number, number, number];

// ─── Snow ──────────────────────────────────────────────────────────────────

const snowVertex = /* glsl */ `
  uniform float uTime, uHeight, uSize, uScale, uSpeed;
  attribute vec3 aRand;
  varying float vA;
  varying float vSpin;
  void main() {
    vec3 p = position;
    p.y = mod(position.y - uTime * uSpeed * (0.55 + aRand.x * 0.9), uHeight);
    p.x += sin(uTime * (0.3 + aRand.y * 0.5) + aRand.z * 6.28) * (0.3 + aRand.y * 0.6);
    p.z += cos(uTime * (0.25 + aRand.z * 0.4) + aRand.x * 6.28) * 0.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(60.0, uSize * (0.5 + aRand.y) * projectionMatrix[1][1] * uScale / -mv.z);
    vA = smoothstep(0.0, 1.0, p.y) * (0.45 + 0.55 * aRand.z);
    vSpin = uTime * (aRand.x - 0.5) + aRand.y * 6.28;
  }
`;

const snowFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity, uUseMap;
  uniform sampler2D uMap;
  varying float vA;
  varying float vSpin;
  void main() {
    float a;
    if (uUseMap > 0.5) {
      vec2 c = gl_PointCoord - 0.5;
      float s = sin(vSpin), co = cos(vSpin);
      a = texture2D(uMap, mat2(co, -s, s, co) * c + 0.5).a;
    } else {
      a = smoothstep(0.5, 0.12, length(gl_PointCoord - 0.5));
    }
    a *= vA * uOpacity;
    if (a < 0.02) discard;
    gl_FragColor = vec4(uColor, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface SnowProps {
  count?: number;
  area?: V3;
  position?: V3;
  size?: number;
  speed?: number;
  color?: string;
  opacity?: number;
  flakes?: boolean;
}

export function Snow({ count = 1800, area = [70, 30, 60], position = [0, 0, 0], size = 0.14, speed = 1.3, color = "#ffffff", opacity = 0.9, flakes = false }: SnowProps) {
  const reduced = useStore((s) => s.reducedMotion);
  const low = useStore((s) => s.quality === "low");
  const n = Math.round(count * (low ? 0.45 : 1) * (reduced ? 0.4 : 1));

  const geometry = useMemo(() => {
    const r = rng(n + area[0]);
    const pos = new Float32Array(n * 3);
    const rand = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos.set([(r() - 0.5) * area[0], r() * area[1], (r() - 0.5) * area[2]], i * 3);
      rand.set([r(), r(), r()], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aRand", new BufferAttribute(rand, 3));
    return g;
  }, [n, area[0], area[1], area[2]]);

  const material = useMemo(() => {
    const map: Texture | null = flakes ? snowflakeTexture() : null;
    return new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uHeight: { value: area[1] },
        uSize: { value: size },
        uScale: { value: 500 },
        uSpeed: { value: speed },
        uColor: { value: new Color(color) },
        uOpacity: { value: opacity },
        uUseMap: { value: map ? 1 : 0 },
        uMap: { value: map },
      },
      vertexShader: snowVertex,
      fragmentShader: snowFragment,
    });
  }, [area[1], size, speed, color, opacity, flakes]);
  useDispose(geometry, material);

  useFrame(({ clock, gl }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uScale.value = gl.domElement.height * 0.5;
  });

  return <points geometry={geometry} material={material} position={position} frustumCulled={false} />;
}

// ─── Confetti ──────────────────────────────────────────────────────────────

const CONFETTI = ["#ff4d6d", "#ffd166", "#4cc9f0", "#80ed99", "#c77dff", "#ff9e00", "#ffffff"];

const confettiVertex = /* glsl */ `
  uniform float uTime, uStart, uLife, uFall, uLoop, uHeight;
  uniform vec3 uOrigin;
  attribute vec3 aOffset, aVel, aColor;
  attribute vec4 aSpin;
  varying vec3 vColor;
  varying float vShade;
  mat3 rot(vec3 a, float ang) {
    a = normalize(a);
    float s = sin(ang), c = cos(ang), o = 1.0 - c;
    return mat3(o*a.x*a.x + c, o*a.x*a.y + a.z*s, o*a.z*a.x - a.y*s,
                o*a.x*a.y - a.z*s, o*a.y*a.y + c, o*a.y*a.z + a.x*s,
                o*a.z*a.x + a.y*s, o*a.y*a.z - a.x*s, o*a.z*a.z + c);
  }
  void main() {
    vec3 p;
    float scale = 1.0;
    float t = uTime - uStart;
    if (uLoop > 0.5) {
      p = uOrigin + aOffset;
      p.y = uOrigin.y + mod(aOffset.y - uTime * uFall * (0.6 + aSpin.w * 0.8), uHeight);
      p.x += sin(uTime * 1.3 + aSpin.w * 20.0) * 0.6;
      t = uTime;
    } else {
      t -= aSpin.w * 0.12;
      scale = step(0.0, t) * (1.0 - smoothstep(uLife - 1.0, uLife, t));
      float drag = 2.1;
      float e = (1.0 - exp(-drag * max(t, 0.0))) / drag;
      p = uOrigin + aOffset + aVel * e;
      p.y -= uFall * (t - e) * (0.7 + aSpin.w * 0.6);
      p.x += sin(t * 3.0 + aSpin.w * 30.0) * 0.3 * min(t, 1.0);
      p.z += cos(t * 2.4 + aSpin.w * 17.0) * 0.25 * min(t, 1.0);
    }
    mat3 r = rot(aSpin.xyz, t * (2.5 + aSpin.w * 6.0));
    vec3 n = r * vec3(0.0, 0.0, 1.0);
    vShade = 0.6 + 0.65 * abs(n.z);
    vColor = aColor;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p + r * position * scale, 1.0);
  }
`;

const confettiFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vShade;
  void main() {
    gl_FragColor = vec4(vColor * vShade, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function confettiGeometry(count: number, size: number, seed: number, offset: V3, velocity: (r: () => number) => V3) {
  const base = new PlaneGeometry(size, size * 0.55);
  const g = new InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute("position", base.getAttribute("position"));
  const r = rng(seed);
  const off = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const spin = new Float32Array(count * 4);
  const c = new Color();
  for (let i = 0; i < count; i++) {
    off.set([(r() - 0.5) * offset[0], (offset[1] > 2 ? r() : r() - 0.5) * offset[1], (r() - 0.5) * offset[2]], i * 3);
    vel.set(velocity(r), i * 3);
    c.set(CONFETTI[Math.floor(r() * CONFETTI.length)]).toArray(col, i * 3);
    spin.set([r() - 0.5, r() - 0.5, r() - 0.5, r()], i * 4);
  }
  g.setAttribute("aOffset", new InstancedBufferAttribute(off, 3));
  g.setAttribute("aVel", new InstancedBufferAttribute(vel, 3));
  g.setAttribute("aColor", new InstancedBufferAttribute(col, 3));
  g.setAttribute("aSpin", new InstancedBufferAttribute(spin, 4));
  g.instanceCount = count;
  return g;
}

function confettiMaterial(loop: boolean) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uStart: { value: -1000 },
      uLife: { value: 6 },
      uFall: { value: loop ? 1.1 : 1.6 },
      uLoop: { value: loop ? 1 : 0 },
      uHeight: { value: 20 },
      uOrigin: { value: new Vector3() },
    },
    vertexShader: confettiVertex,
    fragmentShader: confettiFragment,
  });
}

interface BurstProps {
  /** Changes (cue timestamp) each time a burst should fire; 0 = idle */
  trigger: number;
  origin?: V3;
  count?: number;
  /** Initial velocity spread */
  spread?: number;
  lift?: number;
  direction?: V3;
  size?: number;
  delay?: number;
}

export function ConfettiBurst({ trigger, origin = [0, 0, 0], count = 320, spread = 14, lift = 9, direction = [0, 0, 0], size = 0.22, delay = 0 }: BurstProps) {
  const low = useStore((s) => s.quality === "low");
  const n = Math.round(count * (low ? 0.55 : 1));
  const mesh = useRef<Mesh>(null);
  const pending = useRef(false);

  const geometry = useMemo(
    () =>
      confettiGeometry(n, size, n + Math.round(origin[0] * 10) + 3, [0.6, 0.6, 0.6], (r) => {
        const a = r() * Math.PI * 2;
        const s = Math.sqrt(r()) * spread;
        return [Math.cos(a) * s + direction[0], lift * (0.35 + r() * 0.9) + direction[1], Math.sin(a) * s * 0.6 + direction[2]];
      }),
    [n, size, spread, lift, origin[0], direction[0], direction[1], direction[2]],
  );
  const material = useMemo(() => confettiMaterial(false), []);
  useDispose(geometry, material);

  useEffect(() => {
    if (!trigger) return;
    const id = setTimeout(() => (pending.current = true), delay);
    return () => clearTimeout(id);
  }, [trigger, delay]);

  useFrame(({ clock }) => {
    const u = material.uniforms;
    u.uTime.value = clock.elapsedTime;
    if (pending.current) {
      pending.current = false;
      u.uStart.value = clock.elapsedTime;
      u.uOrigin.value.set(...origin);
    }
    if (mesh.current) mesh.current.visible = clock.elapsedTime - u.uStart.value < u.uLife.value + 0.5;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} visible={false} />;
}

export function ConfettiRain({ count = 220, origin = [0, -6, 0], area = [30, 22, 16], size = 0.18 }: { count?: number; origin?: V3; area?: V3; size?: number }) {
  const low = useStore((s) => s.quality === "low");
  const reduced = useStore((s) => s.reducedMotion);
  const n = Math.round(count * (low ? 0.5 : 1) * (reduced ? 0.4 : 1));
  const geometry = useMemo(() => confettiGeometry(n, size, n * 7, area, () => [0, 0, 0]), [n, size, area[0], area[1], area[2]]);
  const material = useMemo(() => confettiMaterial(true), []);
  useDispose(geometry, material);

  useFrame(({ clock }) => {
    const u = material.uniforms;
    u.uTime.value = clock.elapsedTime;
    u.uHeight.value = area[1];
    u.uOrigin.value.set(...origin);
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}

// ─── Sparkles ──────────────────────────────────────────────────────────────
// NaN-safe: a gaussian falloff (1/distance shaders blow up bloom on some GPUs)

const sparkleVertex = /* glsl */ `
  uniform float uTime, uSize, uDpr, uSpeed;
  attribute vec3 aRand;
  varying float vA;
  void main() {
    vec3 p = position;
    float t = uTime * uSpeed;
    p.x += sin(t * (0.6 + aRand.x) + aRand.y * 6.28) * 0.6;
    p.y += cos(t * (0.5 + aRand.y) + aRand.z * 6.28) * 0.5;
    p.z += sin(t * (0.4 + aRand.z) + aRand.x * 6.28) * 0.6;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(48.0, uSize * (0.6 + aRand.x * 0.8) * uDpr * 34.0 / max(1.0, -mv.z));
    vA = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.2 + aRand.y * 2.0) + aRand.z * 20.0), 2.0);
  }
`;

const sparkleFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vA;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d2 = dot(c, c);
    float a = (exp(-d2 * 40.0) + 0.45 * exp(-d2 * 400.0) * 2.0) * smoothstep(0.25, 0.12, d2);
    gl_FragColor = vec4(uColor * 1.5, min(1.0, a) * vA * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface SparkleProps {
  count?: number;
  position?: V3;
  scale?: V3;
  size?: number;
  speed?: number;
  color?: string;
  opacity?: number;
}

export function Sparkles({ count = 60, position = [0, 0, 0], scale = [10, 10, 10], size = 4, speed = 0.4, color = "#ffe9a8", opacity = 1 }: SparkleProps) {
  const dpr = useThree((s) => s.viewport.dpr);
  const geometry = useMemo(() => {
    const r = rng(count * 31 + Math.round(scale[0]));
    const pos = new Float32Array(count * 3);
    const rand = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos.set([(r() - 0.5) * scale[0], (r() - 0.5) * scale[1], (r() - 0.5) * scale[2]], i * 3);
      rand.set([r(), r(), r()], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aRand", new BufferAttribute(rand, 3));
    return g;
  }, [count, scale[0], scale[1], scale[2]]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: size },
          uDpr: { value: 1 },
          uSpeed: { value: speed },
          uColor: { value: new Color(color) },
          uOpacity: { value: opacity },
        },
        vertexShader: sparkleVertex,
        fragmentShader: sparkleFragment,
      }),
    [size, speed, color, opacity],
  );
  useDispose(geometry, material);
  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uDpr.value = dpr;
  });
  return <points geometry={geometry} material={material} position={position} frustumCulled={false} />;
}
