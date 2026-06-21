'use client';

import {
  EffectComposer,
  Bloom,
  Noise,
  Vignette,
  BrightnessContrast,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';

interface PostProcessingProps {
  config: {
    bloomIntensity: number;
    bloomRadius: number;
    grainAmount: number;
    scanlines: boolean;
  };
}

/**
 * Post-processing stack.
 *
 * NOTE: Chromatic aberration already lives inside ORGANIC_FRAGMENT
 * (see shaders/index.ts → chromaticAberration()). We intentionally do
 * NOT add a second CA pass here — stacking two aberration effects
 * doubled the RGB split and produced a blurry/glitchy look that read
 * as a bug rather than an aesthetic choice.
 */
export function PostProcessing({ config }: PostProcessingProps) {
  return (
    <EffectComposer multisampling={0}>
      {/* Bloom — luminance threshold raised so only true bright spots
          (edge glow, particles) bloom. Background is near-black after
          color grading, so it no longer blows out the whole frame. */}
      <Bloom
        intensity={config.bloomIntensity}
        luminanceThreshold={0.55}
        luminanceSmoothing={0.3}
        radius={config.bloomRadius}
        blendFunction={BlendFunction.SCREEN}
      />

      <Noise
        opacity={config.grainAmount}
        blendFunction={BlendFunction.OVERLAY}
      />

      <Vignette
        darkness={0.7}
        offset={0.2}
        blendFunction={BlendFunction.NORMAL}
      />

      <BrightnessContrast
        brightness={-0.02}
        contrast={0.15}
      />
    </EffectComposer>
  );
}