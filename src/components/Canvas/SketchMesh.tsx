'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ORGANIC_VERTEX, ORGANIC_FRAGMENT } from '@/shaders';
import { computePlaneDimensions } from '@/utils/textureUtils';
import { useSketchStore } from '@/store/sketchStore';

interface SketchMeshProps {
  mouseRef: React.MutableRefObject<{ position: THREE.Vector2; velocity: number }>;
  config: {
    breathScale: number;
    breathSpeed: number;
    glitchIntensity: number;
    myceliumDensity: number;
    aberrationStrength: number;
    sketchMode: number;  // 1 = white-paper sketch, 0 = dark/photo — passed from Scene (auto or manual)
    darkenBg: number;    // 0–1 background crush strength — passed from Scene (auto or manual)
  };
}

export function SketchMesh({ mouseRef, config }: SketchMeshProps) {
  const meshRef     = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  // Only textures come straight from the store — color-grading params
  // are resolved upstream in Scene.tsx (auto-detect vs manual override)
  const { imageTexture, edgeTexture } = useSketchStore();

  const { width: planeW, height: planeH } = useMemo(() => {
    if (!imageTexture?.image) return { width: 2, height: 2 };
    const { width, height } = imageTexture.image as HTMLImageElement | ImageData;
    return computePlaneDimensions(width, height, 2.2, 2.2);
  }, [imageTexture]);

  const uniforms = useMemo(
    () => ({
      uTime:               { value: 0 },
      uTexture:            { value: imageTexture },
      uEdgeTexture:        { value: edgeTexture },
      uMouse:              { value: new THREE.Vector2(0, 0) },
      uResolution:         { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uBreathScale:        { value: config.breathScale },
      uBreathSpeed:        { value: config.breathSpeed },
      uGlitchIntensity:    { value: config.glitchIntensity },
      uMyceliumDensity:    { value: config.myceliumDensity },
      uGlowColor:          { value: new THREE.Color(0.18, 0.65, 0.3) },
      uAberrationStrength: { value: config.aberrationStrength },
      uSketchMode:         { value: config.sketchMode },
      uDarkenBg:           { value: config.darkenBg },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useMemo(() => {
    if (!uniforms) return;
    uniforms.uTexture.value     = imageTexture;
    uniforms.uEdgeTexture.value = edgeTexture;
  }, [imageTexture, edgeTexture, uniforms]);

  useMemo(() => {
    if (!uniforms) return;
    uniforms.uBreathScale.value        = config.breathScale;
    uniforms.uGlitchIntensity.value    = config.glitchIntensity;
    uniforms.uMyceliumDensity.value    = config.myceliumDensity;
    uniforms.uAberrationStrength.value = config.aberrationStrength;
    uniforms.uSketchMode.value         = config.sketchMode;
    uniforms.uDarkenBg.value           = config.darkenBg;
  }, [config, uniforms]);

  useFrame(({ clock }) => {
    if (!materialRef.current) return;
    const u = materialRef.current.uniforms;
    u.uTime.value = clock.getElapsedTime();
    u.uMouse.value.lerp(mouseRef.current.position, 0.06);
  });

  if (!imageTexture || !edgeTexture) return null;

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[planeW, planeH, 64, 64]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={ORGANIC_VERTEX}
        fragmentShader={ORGANIC_FRAGMENT}
        uniforms={uniforms as any}
        side={THREE.FrontSide}
      />
    </mesh>
  );
}