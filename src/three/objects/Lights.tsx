import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  InstancedMesh,
  Matrix4,
  Material,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
} from "three";
import { glowTexture } from "../textures";
import { useDispose } from "../useDispose";

type V3 = [number, number, number];

export const LIGHT_COLORS = ["#ff4d4d", "#ffd166", "#4cc9f0", "#80ed99", "#ff70a6"];

/** Soft additive glow billboard */
export function Glow({ position, color = "#ffcc77", size = 2, opacity = 0.8 }: { position: V3 | Vector3; color?: string; size?: number; opacity?: number }) {
  return (
    <sprite position={position as V3} scale={[size, size, 1]}>
      <spriteMaterial map={glowTexture()} color={color} transparent opacity={opacity} blending={AdditiveBlending} depthWrite={false} />
    </sprite>
  );
}

const twinkleVertex = /* glsl */ `
  uniform float uTime, uSize, uScale, uSpeed, uPower;
  attribute vec3 aColor;
  attribute float aPhase;
  varying vec3 vColor;
  varying float vB;
  void main() {
    float w = 0.5 + 0.5 * sin(uTime * uSpeed * (0.6 + fract(aPhase * 0.7)) + aPhase * 6.28);
    vB = mix(0.45, 1.0, w) * uPower;
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(90.0, uSize * projectionMatrix[1][1] * uScale / -mv.z);
  }
`;

const twinkleFragment = /* glsl */ `
  uniform float uIntensity;
  varying vec3 vColor;
  varying float vB;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.17, 0.08, d);
    float halo = exp(-d * d * 24.0) * 0.5 * smoothstep(0.5, 0.3, d);
    vec3 col = mix(vColor, vec3(1.0), core * 0.35) * (core * uIntensity + halo * 1.2);
    gl_FragColor = vec4(col * vB, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface TwinkleProps {
  points: V3[];
  colors?: string[];
  size?: number;
  speed?: number;
  intensity?: number;
  power?: number;
}

/** Hundreds of glowing fairy lights in a single draw call */
export function TwinkleLights({ points, colors = LIGHT_COLORS, size = 0.4, speed = 2.4, intensity = 2.6, power = 1 }: TwinkleProps) {
  const geometry = useMemo(() => {
    const pos = new Float32Array(points.length * 3);
    const col = new Float32Array(points.length * 3);
    const phase = new Float32Array(points.length);
    const c = new Color();
    points.forEach((p, i) => {
      pos.set(p, i * 3);
      c.set(colors[i % colors.length]).toArray(col, i * 3);
      phase[i] = (i * 0.618034) % 1 + (i % colors.length) * 0.13;
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aColor", new BufferAttribute(col, 3));
    g.setAttribute("aPhase", new BufferAttribute(phase, 1));
    g.computeBoundingSphere();
    return g;
  }, [points, colors]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: size },
          uScale: { value: 500 },
          uSpeed: { value: speed },
          uIntensity: { value: intensity },
          uPower: { value: power },
        },
        vertexShader: twinkleVertex,
        fragmentShader: twinkleFragment,
      }),
    [],
  );

  useDispose(geometry, material);
  useFrame(({ clock, gl }) => {
    const u = material.uniforms;
    u.uTime.value = clock.elapsedTime;
    u.uScale.value = gl.domElement.height * 0.5;
    u.uSize.value = size;
    u.uSpeed.value = speed;
    u.uPower.value += (power - u.uPower.value) * 0.08;
  });

  return <points geometry={geometry} material={material} />;
}

/** Points along a sagging cable between two anchors */
export function swag(a: V3, b: V3, sag: number, n: number): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
  });
}

/** A string of bulbs with its wire */
export function StringLights({ from, to, sag = 1, count = 24, size = 0.45, colors }: { from: V3; to: V3; sag?: number; count?: number; size?: number; colors?: string[] }) {
  const points = useMemo(() => swag(from, to, sag, count), [...from, ...to, sag, count]);
  const wire = useMemo(
    () => new TubeGeometry(new CatmullRomCurve3(swag(from, to, sag, 12).map((p) => new Vector3(p[0], p[1] + 0.08, p[2]))), 32, 0.018, 4),
    [...from, ...to, sag],
  );
  useDispose(wire);
  return (
    <group>
      <mesh geometry={wire}>
        <meshStandardMaterial color="#1c2333" roughness={0.6} />
      </mesh>
      <TwinkleLights points={points} colors={colors} size={size} />
    </group>
  );
}

/** Instanced copies of one geometry */
export function Instances({
  geometry,
  material,
  transforms,
  colors,
  castShadow,
  receiveShadow,
}: {
  geometry: BufferGeometry;
  material: Material;
  transforms: Matrix4[];
  colors?: string[];
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    const c = new Color();
    transforms.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      if (colors) mesh.setColorAt(i, c.set(colors[i % colors.length]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [transforms, colors]);
  return <instancedMesh ref={ref} args={[geometry, material, transforms.length]} castShadow={castShadow} receiveShadow={receiveShadow} />;
}
