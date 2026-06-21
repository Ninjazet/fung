'use client';

import { useState, useCallback } from 'react';
import { useSketchStore } from '@/store/sketchStore';
import { processImageToEdges } from '@/utils/edgeDetection';
import { imageDataToTexture } from '@/utils/textureUtils';
import type { EdgeDetectionOptions } from '@/types';

export function useEdgeDetection() {
  const { imageUrl, edgeTexture, setEdgeTexture, setIsProcessing } = useSketchStore();
  const [options, setOptions] = useState<EdgeDetectionOptions>({
    threshold: 0.08,
    blurRadius: 1,
    edgeStrength: 2.5,
    invertEdges: false,
  });

  const reprocess = useCallback(
    async (newOptions?: Partial<EdgeDetectionOptions>) => {
      if (!imageUrl) return;
      const merged = { ...options, ...newOptions };
      if (newOptions) setOptions(merged);

      setIsProcessing(true);
      try {
        edgeTexture?.dispose();
        const { edgeData } = await processImageToEdges(imageUrl, merged, 1024);
        setEdgeTexture(imageDataToTexture(edgeData));
      } finally {
        setIsProcessing(false);
      }
    },
    [imageUrl, options, edgeTexture, setEdgeTexture, setIsProcessing]
  );

  return { options, setOptions, reprocess };
}
