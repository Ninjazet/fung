'use client';

import { useCallback, useRef } from 'react';
import { useSketchStore } from '@/store/sketchStore';
import { processImageToEdges } from '@/utils/edgeDetection';
import { imageDataToTexture } from '@/utils/textureUtils';
import type { EdgeDetectionOptions } from '@/types';

const DEFAULT_EDGE_OPTIONS: EdgeDetectionOptions = {
  threshold: 0.08,
  blurRadius: 1,
  edgeStrength: 2.5,
  invertEdges: false,
};

/**
 * Detect if image has a bright (white paper) background.
 * Samples 300 random pixels and checks average luminance.
 * Returns 1.0 for white-bg sketches, 0.0 for dark/photo images.
 */
function detectSketchMode(imageData: ImageData): { sketchMode: number; darkenBg: number } {
  const { data, width, height } = imageData;
  const samples = 300;
  let totalLum = 0;
  let brightPixels = 0;

  for (let i = 0; i < samples; i++) {
    const x = Math.floor(Math.random() * width);
    const y = Math.floor(Math.random() * height);
    const idx = (y * width + x) * 4;
    const r = data[idx] / 255;
    const g = data[idx + 1] / 255;
    const b = data[idx + 2] / 255;
    const lum = r * 0.2126 + g * 0.7152 + b * 0.0722;
    totalLum += lum;
    if (lum > 0.75) brightPixels++;
  }

  const avgLum = totalLum / samples;
  const brightRatio = brightPixels / samples;

  // High avg luminance + many bright pixels = white paper sketch
  const isSketch = avgLum > 0.55 && brightRatio > 0.4;
  return {
    sketchMode: isSketch ? 1.0 : 0.0,
    darkenBg:   isSketch ? 0.92 : 0.0,
  };
}

export function useImageUpload() {
  const {
    setImageFile, setImageUrl, setImageTexture, setEdgeTexture,
    setIsProcessing, setHasLoaded, setSketchMode, setDarkenBg,
    imageTexture, edgeTexture,
  } = useSketchStore();

  const prevUrlRef = useRef<string | null>(null);

  const processFile = useCallback(
    async (file: File, options = DEFAULT_EDGE_OPTIONS) => {
      if (!file.type.startsWith('image/')) return;
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      imageTexture?.dispose();
      edgeTexture?.dispose();

      setIsProcessing(true);
      setHasLoaded(false);

      try {
        const url = URL.createObjectURL(file);
        prevUrlRef.current = url;
        setImageFile(file);
        setImageUrl(url);

        const { imageData, edgeData } = await processImageToEdges(url, options, 1024);

        // Auto-detect white paper vs dark image
        const { sketchMode, darkenBg } = detectSketchMode(imageData);
        setSketchMode(sketchMode);
        setDarkenBg(darkenBg);

        setImageTexture(imageDataToTexture(imageData));
        setEdgeTexture(imageDataToTexture(edgeData));
        setHasLoaded(true);
      } catch (err) {
        console.error('[LiveSketch] Failed to process image:', err);
      } finally {
        setIsProcessing(false);
      }
    },
    [imageTexture, edgeTexture, setImageFile, setImageUrl, setImageTexture,
     setEdgeTexture, setIsProcessing, setHasLoaded, setSketchMode, setDarkenBg]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => { const f = acceptedFiles[0]; if (f) processFile(f); },
    [processFile]
  );

  return { processFile, onDrop };
}