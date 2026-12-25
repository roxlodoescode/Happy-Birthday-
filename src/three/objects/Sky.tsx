import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, ShaderMaterial, Vector3 } from "three";
import { rng } from "../utils";
import { useDispose } from "../useDispose";

interface SkyProps {
  top: string;
  middle: string;
  bottom: string;
  aurora?: number;
  glowDir?: [number, number, number];
  glowColor?: string;
  glow?: number;
}

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFragment = /* glsl */ `
  uniform vec3 uTop, uMid, uBot, uGlowColor, uGlowDir;
  uniform float uAurora, uGlow, uTime;
  varying vec3 vDir;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = h > 0.0 ? mix(uMid, uTop, smoothstep(0.0, 0.5, h)) : mix(uMid, uBot, smoothstep(0.0, 0.25, -h));
    if (uAurora > 0.0) {
      float wave = fbm(vec2(d.x * 2.4 + uTime * 0.035, d.z * 2.4));
      float folds = fbm(vec2(d.x * 11.0 + wave * 4.0, d.z * 11.0 - uTime * 0.06));
      float lift = h - wave * 0.22 + 0.08;
      float band = smoothstep(0.06, 0.13, lift) * smoothstep(0.42, 0.14, lift);
      vec3 ac = mix(vec3(0.05, 0.85, 0.55), vec3(0.42, 0.22, 1.0), smoothstep(0.12, 0.38, lift));
      col += ac * band * pow(folds, 2.5) * 1.5 * uAurora;
    }
    float g = max(dot(d, normalize(uGlowDir)), 0.0);
    col += uGlowColor * (pow(g, 700.0) * 1.4 + pow(g, 40.0) * 0.22 + pow(g, 5.0) * 0.1) * uGlow;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function SkyDome({ top, middle, bottom, aurora = 0, glowDir = [0.4, 0.4, -0.8], glowColor = "#ffffff", glow = 1 }: SkyProps) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new Color() },
          uMid: { value: new Color() },
          uBot: { value: new Color() },
          uGlowColor: { value: new Color() },
          uGlowDir: { value: new Vector3() },
          uAurora: { value: 0 },
          uGlow: { value: 1 },
          uTime: { value: 0 },
        },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
      }),
    [],
  );

  useDispose(material);
  useLayoutEffect(() => {
    const u = material.uniforms;
    u.uTop.value.set(top);
    u.uMid.value.set(middle);
    u.uBot.value.set(bottom);
    u.uGlowColor.value.set(glowColor);
    u.uGlowDir.value.set(...glowDir);
    u.uAurora.value = aurora;
    u.uGlow.value = glow;
  });

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[320, 32, 20]} />
    </mesh>
  );
}

export function Stars({ count = 900, radius = 280, size = 2.2, minY = 0.04 }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const geometry = useMemo(() => {
    const r = rng(count);
    const pos = new Float32Array(count * 3);
    const data = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const u = minY + r() * (1 - minY);
      const theta = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(theta) * s * radius, u * radius, Math.sin(theta) * s * radius], i * 3);
      data.set([r() * 6.28, 0.4 + Math.pow(r(), 3) * 1.6], i * 2);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aData", new BufferAttribute(data, 2));
    return g;
  }, [count, radius, minY]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uSize: { value: 2 } },
        vertexShader: /* glsl */ `
          attribute vec2 aData;
          uniform float uTime, uSize;
          varying float vA;
          void main() {
            vA = 0.55 + 0.45 * sin(uTime * (0.6 + aData.y) + aData.x * 3.0);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = uSize * aData.y;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.05, d) * vA;
            gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * 1.6, a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  useDispose(geometry, material);
  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uSize.value = size * dpr;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
