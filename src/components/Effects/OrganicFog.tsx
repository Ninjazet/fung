'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NOISE_GLSL_EXPORT } from '@/shaders/fogShader';

const FOG_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FOG_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;

  varying vec2 vUv;

  float hash(float n) { return fract(sin(n) * 43758.5453123); }
  float hash(vec2 p)  { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), u.x),
               mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = mat2(1.6,1.2,-1.2,1.6)*p;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Slow, drifting organic fog
    vec2 p = vUv * 2.5;
    float t = uTime * 0.04;

    float fog  = fbm(p + t);
    fog += fbm(p * 1.5 + vec2(1.7, 2.3) - t * 0.5) * 0.5;
    fog = (fog - 0.4) * 0.6; // remap

    // Only near edges of screen (ambient rim fog)
    vec2 vig = vUv - 0.5;
    float rim = pow(length(vig) * 1.8, 3.0);
    fog *= rim;
    fog = clamp(fog, 0.0, 1.0);

    // Dark moss color
    vec3 fogColor = vec3(0.04, 0.10, 0.06);
    gl_FragColor = vec4(fogColor, fog * uOpacity);
  }
`;

interface OrganicFogProps {
  opacity?: number;
}

export function OrganicFog({ opacity = 0.35 }: OrganicFogProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime:    { value: 0 },
      uOpacity: { value: opacity },
    }),
    [opacity]
  );

  useFrame(({ clock }) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <mesh position={[0, 0, 0.15]} renderOrder={1}>
      <planeGeometry args={[4, 4]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={FOG_VERTEX}
        fragmentShader={FOG_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.NormalBlending}
      />
    </mesh>
  );
}
