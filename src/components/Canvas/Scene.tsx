'use client';

import { Suspense, useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { useControls, folder } from 'leva';
import { SketchMesh } from './SketchMesh';
import { ParticleSystem } from './ParticleSystem';
import { PostProcessing } from './PostProcessing';
import { MycelliumLines } from '@/components/Effects/MycelliumLines';
import { useMouseTracker } from '@/hooks/useMouseTracker';
import { useSketchStore } from '@/store/sketchStore';

interface SceneProps {
  containerRef: React.RefObject<HTMLDivElement>;
}

function SceneContents({ containerRef }: SceneProps) {
  const mouseRef = useMouseTracker(containerRef);
  const { hasLoaded, sketchMode: autoSketchMode, darkenBg: autoDarkenBg } = useSketchStore();

  // Adaptive performance: PerformanceMonitor scales this down/up;
  // multiplies particle count so low-end devices stay smooth.
  const [perfScale, setPerfScale] = useState(1);

  const {
    breathScale,
    breathSpeed,
    glitchIntensity,
    myceliumDensity,
    aberrationStrength,
    particleCount,
    particleSize,
    flowSpeed,
    bloomIntensity,
    bloomRadius,
    grainAmount,
    scanlines,
    autoDetectPalette,
    manualSketchMode,
    manualDarkenBg,
  } = useControls('Living Sketchbook', {
    Motion: folder({
      breathScale:        { value: 1.0,  min: 0,    max: 3,     step: 0.05 },
      breathSpeed:        { value: 1.0,  min: 0,    max: 4,     step: 0.1  },
      glitchIntensity:    { value: 0.4,  min: 0,    max: 2,     step: 0.05 },
      myceliumDensity:    { value: 0.6,  min: 0,    max: 2,     step: 0.05 },
      aberrationStrength: { value: 1.0,  min: 0,    max: 5,     step: 0.1  },
    }),
    Particles: folder({
      particleCount: { value: 4000, min: 1000, max: 20000, step: 500 },
      particleSize:  { value: 1.5,  min: 0.5,  max: 5,     step: 0.1  },
      flowSpeed:     { value: 0.4,  min: 0.1,  max: 2,     step: 0.05 },
    }),
    'Post FX': folder({
      bloomIntensity: { value: 0.4,  min: 0, max: 3,   step: 0.05 },
      bloomRadius:    { value: 0.5,  min: 0, max: 1,   step: 0.05 },
      grainAmount:    { value: 0.12, min: 0, max: 0.5, step: 0.01 },
      scanlines:      { value: false },
    }),
    Palette: folder({
      // When true (default) the app auto-detects white-paper sketch vs
      // dark/photo image. Turn off to override manually if detection misfires.
      autoDetectPalette: { value: true, label: 'Auto Detect' },
      manualSketchMode:  { value: true, label: 'Sketch Mode (manual)' },
      manualDarkenBg:    { value: 0.9,  min: 0, max: 1, step: 0.05, label: 'Darken BG (manual)' },
    }),
  });

  // Resolve final palette params: auto (from image analysis) or manual override
  const sketchMode = autoDetectPalette ? autoSketchMode : (manualSketchMode ? 1.0 : 0.0);
  const darkenBg   = autoDetectPalette ? autoDarkenBg   : manualDarkenBg;

  const handleDecline = useCallback(() => setPerfScale((s) => Math.max(0.4, s - 0.2)), []);
  const handleIncline = useCallback(() => setPerfScale((s) => Math.min(1, s + 0.1)), []);

  return (
    <>
      <ambientLight intensity={0.05} color="#0a180d" />

      <SketchMesh
        mouseRef={mouseRef}
        config={{ breathScale, breathSpeed, glitchIntensity, myceliumDensity, aberrationStrength, sketchMode, darkenBg }}
      />

      <MycelliumLines lineCount={200} maxLength={0.22} />

      {hasLoaded && (
        <ParticleSystem
          count={Math.round(particleCount * perfScale)}
          mouseRef={mouseRef}
          config={{ particleSize, flowSpeed }}
        />
      )}

      <PostProcessing
        config={{ bloomIntensity, bloomRadius, grainAmount, scanlines }}
      />

      <PerformanceMonitor onDecline={handleDecline} onIncline={handleIncline} />
    </>
  );
}

export function Scene({ containerRef }: SceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 2.2], fov: 50, near: 0.01, far: 100 }}
      gl={{
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
        stencil: false,
        depth: true,
        preserveDrawingBuffer: true, // required so GIF export can read back rendered pixels
      }}
      dpr={[1, 1.5]}
      style={{ background: '#020805' }}
    >
      <color attach="background" args={['#020805']} />

      <Suspense fallback={null}>
        <SceneContents containerRef={containerRef} />
      </Suspense>
    </Canvas>
  );
}