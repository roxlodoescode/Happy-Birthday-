import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferGeometry, Color, Group, ShaderMaterial, SphereGeometry } from "three";
import { cached, merge, place, rng } from "../utils";
import { useDispose } from "../useDispose";

type V3 = [number, number, number];

function puff(variant: number) {
  return cached(`geo:cloud:${variant}`, () => {
    const r = rng(variant * 97 + 3);
    const parts: BufferGeometry[] = [];
    const lumps = 9;
    for (let i = 0; i < lumps; i++) {
      const x = (i / (lumps - 1) - 0.5) * 4.6 + (r() - 0.5) * 0.6;
      const size = (1 - Math.abs(x) / 3.4) * (0.9 + r() * 0.6) + 0.2;
      parts.push(place(new SphereGeometry(size, 18, 14), [x, size * 0.35 + (r() - 0.5) * 0.25, (r() - 0.5) * 1.1], undefined, [1, 0.82, 1]));
    }
    return merge(parts);
  });
}

const vertex = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  varying float vY;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - wp.xyz);
    vY = position.y;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uLight, uShade, uRim;
  uniform float uOpacity;
  varying vec3 vN;
  varying vec3 vV;
  varying float vY;
  void main() {
    float l = dot(normalize(vN), normalize(vec3(0.35, 0.85, 0.4))) * 0.5 + 0.5;
    float h = smoothstep(-0.3, 1.4, vY);
    vec3 col = mix(uShade, uLight, smoothstep(0.2, 0.95, l * 0.6 + h * 0.4));
    float rim = pow(1.0 - clamp(dot(normalize(vN), vV), 0.0, 1.0), 2.5);
    col += uRim * rim * 0.45;
    gl_FragColor = vec4(col, uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface CloudSpec {
  p: V3;
  s: number;
  v?: number;
}

export function Clouds({ items, light = "#fff6fb", shade = "#c9a7ea", rim = "#ffd6a5", drift = 0.25, opacity = 1 }: { items: CloudSpec[]; light?: string; shade?: string; rim?: string; drift?: number; opacity?: number }) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: opacity < 1,
        uniforms: {
          uLight: { value: new Color(light) },
          uShade: { value: new Color(shade) },
          uRim: { value: new Color(rim) },
          uOpacity: { value: opacity },
        },
        vertexShader: vertex,
        fragmentShader: fragment,
      }),
    [light, shade, rim, opacity],
  );
  useDispose(material);
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    group.current?.children.forEach((c, i) => {
      c.position.x = items[i].p[0] + Math.sin(clock.elapsedTime * 0.08 + i * 1.7) * drift * 6;
      c.position.y = items[i].p[1] + Math.sin(clock.elapsedTime * 0.3 + i) * drift;
    });
  });
  return (
    <group ref={group}>
      {items.map((c, i) => (
        <mesh key={i} geometry={puff(c.v ?? i % 4)} material={material} position={c.p} scale={c.s} />
      ))}
    </group>
  );
}
