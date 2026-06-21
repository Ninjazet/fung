'use client';

import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PARTICLE_VERTEX, PARTICLE_FRAGMENT } from '@/shaders';
import { sampleParticlesFromEdges } from '@/utils/textureUtils';
import { useSketchStore } from '@/store/sketchStore';
import type { ParticleUniforms } from '@/types';

interface ParticleSystemProps {
  count?: number;
  mouseRef: React.MutableRefObject<{
    position: THREE.Vector2;
    velocity: number;
  }>;
  config: {
    particleSize: number;
    flowSpeed: number;
  };
}

export function ParticleSystem({
  count = 8000,
  mouseRef,
  config,
}: ParticleSystemProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const geometryRef = useRef<THREE.BufferGeometry>(null);

  const { edgeTexture, imageTexture } = useSketchStore();

  // Build geometry attributes from edge data
  const { positions, uvOffsets, speeds, phases } = useMemo(() => {
    if (!edgeTexture?.image) {
      // Fallback: scatter randomly
      const positions = new Float32Array(count * 3);
      const uvOffsets = new Float32Array(count * 2);
      const speeds    = new Float32Array(count);
      const phases    = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        positions[i * 3]     = (Math.random() - 0.5) * 2.2;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 2.2;
        positions[i * 3 + 2] = 0;
        uvOffsets[i * 2]     = Math.random();
        uvOffsets[i * 2 + 1] = Math.random();
        speeds[i]  = Math.random();
        phases[i]  = Math.random() * Math.PI * 2;
      }
      return { positions, uvOffsets, speeds, phases };
    }

    // Sample from edge map
    // DataTexture stores image as { data: Uint8Array, width, height } — not a native ImageData
    const raw = edgeTexture.image as { data: Uint8Array; width: number; height: number };
    const clamped = new Uint8ClampedArray(raw.data.length);
    clamped.set(raw.data);
    const edgePixels = new ImageData(clamped, raw.width, raw.height);

    const { positions, uvOffsets, speeds } = sampleParticlesFromEdges(
      edgePixels,
      count,
      0.16 // raised from 0.1 — crosshatched/shaded sketches have lots of
           // faint edges; this keeps particles on the strong strokes only
    );

    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      phases[i] = Math.random() * Math.PI * 2;
    }

    return { positions, uvOffsets, speeds, phases };
  }, [edgeTexture, count]);

  // Uniforms
  const uniforms = useMemo<ParticleUniforms>(
    () => ({
      uTime:          { value: 0 },
      uEdgeTexture:   { value: edgeTexture },
      uMouse:         { value: new THREE.Vector2(0, 0) },
      uMouseVelocity: { value: 0 },
      uParticleSize:  { value: config.particleSize },
      uFlowSpeed:     { value: config.flowSpeed },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Sync texture
  useEffect(() => {
    if (uniforms) uniforms.uEdgeTexture.value = edgeTexture;
  }, [edgeTexture, uniforms]);

  // Sync config
  useEffect(() => {
    if (!uniforms) return;
    uniforms.uParticleSize.value = config.particleSize;
    uniforms.uFlowSpeed.value    = config.flowSpeed;
  }, [config, uniforms]);

  useFrame(({ clock }) => {
    if (!materialRef.current) return;
    const u = materialRef.current.uniforms;
    u.uTime.value = clock.getElapsedTime();
    u.uMouse.value.lerp(mouseRef.current.position, 0.04);
    u.uMouseVelocity.value += (mouseRef.current.velocity - u.uMouseVelocity.value) * 0.1;
  });

  if (!imageTexture) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-aUvOrigin"
          args={[uvOffsets, 2]}
        />
        <bufferAttribute
          attach="attributes-aSpeed"
          args={[speeds, 1]}
        />
        <bufferAttribute
          attach="attributes-aPhase"
          args={[phases, 1]}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={PARTICLE_VERTEX}
        fragmentShader={PARTICLE_FRAGMENT}
        uniforms={uniforms as any}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}