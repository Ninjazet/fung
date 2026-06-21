'use client';

import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MYCELIUM_VERTEX, MYCELIUM_FRAGMENT } from '@/shaders';
import { useSketchStore } from '@/store/sketchStore';

interface MycelliumLinesProps {
  lineCount?: number;
  maxLength?: number;
}

// Hash function matching the GLSL version
function hash(x: number, y: number): number {
  return Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
}

function fbm(x: number, y: number, time = 0): number {
  let val = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < 4; i++) {
    const nx = x * freq + time * 0.03;
    const ny = y * freq + time * 0.02;
    const ix = Math.floor(nx), iy = Math.floor(ny);
    const fx = nx - ix, fy = ny - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    val +=
      amp *
      ((1 - u) * (1 - v) * hash(ix, iy) +
       u * (1 - v) * hash(ix + 1, iy) +
       (1 - u) * v * hash(ix, iy + 1) +
       u * v * hash(ix + 1, iy + 1));
    amp *= 0.5;
    freq *= 2;
  }
  return val;
}

export function MycelliumLines({ lineCount = 180, maxLength = 0.25 }: MycelliumLinesProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const growthRef = useRef(0);
  const { hasLoaded } = useSketchStore();

  // Build a network of branching line segments
  const { positions, progresses, speeds } = useMemo(() => {
    const segCount = lineCount * 6; // each "branch" = 6 segments
    const pos  = new Float32Array(segCount * 2 * 3); // 2 verts per segment
    const prog = new Float32Array(segCount * 2);
    const spd  = new Float32Array(segCount * 2);

    let idx = 0;
    for (let i = 0; i < lineCount; i++) {
      // Random start point biased towards center
      let x = (Math.random() - 0.5) * 1.8;
      let y = (Math.random() - 0.5) * 1.8;
      const totalProg = i / lineCount;

      for (let s = 0; s < 6; s++) {
        // Direction with FBM warp
        const angle = Math.PI * 2 * fbm(x * 3, y * 3) + totalProg * Math.PI * 2;
        const len   = maxLength * (0.3 + Math.random() * 0.7);
        const nx = x + Math.cos(angle) * len;
        const ny = y + Math.sin(angle) * len;

        // First vertex
        pos[idx * 6]     = x;
        pos[idx * 6 + 1] = y;
        pos[idx * 6 + 2] = 0;
        // Second vertex
        pos[idx * 6 + 3] = nx;
        pos[idx * 6 + 4] = ny;
        pos[idx * 6 + 5] = 0;

        const segProg = (totalProg + s / lineCount * 0.1) % 1;
        prog[idx * 2]     = segProg;
        prog[idx * 2 + 1] = segProg + 0.02;
        spd[idx * 2]      = 0.4 + Math.random() * 0.6;
        spd[idx * 2 + 1]  = 0.4 + Math.random() * 0.6;

        x = nx;
        y = ny;
        idx++;
      }
    }
    return { positions: pos, progresses: prog, speeds: spd };
  }, [lineCount, maxLength]);

  const uniforms = useMemo(
    () => ({
      uTime:   { value: 0 },
      uGrowth: { value: 0 },
      uColor:  { value: new THREE.Color(0.18, 0.7, 0.35) },
    }),
    []
  );

  // Reset growth on new image
  useEffect(() => {
    if (hasLoaded) growthRef.current = 0;
  }, [hasLoaded]);

  useFrame(({ clock }) => {
    if (!materialRef.current || !hasLoaded) return;
    const t = clock.getElapsedTime();
    materialRef.current.uniforms.uTime.value   = t;
    // Slow organic growth reveal
    growthRef.current = Math.min(growthRef.current + 0.0008, 1.0);
    materialRef.current.uniforms.uGrowth.value = growthRef.current;
  });

  if (!hasLoaded) return null;

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position"  args={[positions,  3]} />
        <bufferAttribute attach="attributes-aProgress" args={[progresses, 1]} />
        <bufferAttribute attach="attributes-aSpeed"    args={[speeds,     1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={MYCELIUM_VERTEX}
        fragmentShader={MYCELIUM_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </lineSegments>
  );
}
