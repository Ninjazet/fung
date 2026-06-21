import { create } from 'zustand';
import * as THREE from 'three';
import type { SketchState } from '@/types';

interface ExtendedSketchState extends SketchState {
  sketchMode: number;   // 1.0 = white paper sketch, 0.0 = dark/photo
  darkenBg: number;     // 0–1 how aggressively to crush bright areas
  setSketchMode: (v: number) => void;
  setDarkenBg: (v: number) => void;
}

export const useSketchStore = create<ExtendedSketchState>((set) => ({
  imageFile: null,
  imageUrl: null,
  imageTexture: null,
  edgeTexture: null,
  isProcessing: false,
  hasLoaded: false,
  sketchMode: 1.0,
  darkenBg: 0.9,

  setImageFile:    (file)    => set({ imageFile: file }),
  setImageUrl:     (url)     => set({ imageUrl: url }),
  setImageTexture: (texture) => set({ imageTexture: texture }),
  setEdgeTexture:  (texture) => set({ edgeTexture: texture }),
  setIsProcessing: (v)       => set({ isProcessing: v }),
  setHasLoaded:    (v)       => set({ hasLoaded: v }),
  setSketchMode:   (v)       => set({ sketchMode: v }),
  setDarkenBg:     (v)       => set({ darkenBg: v }),

  reset: () => set({
    imageFile: null,
    imageUrl: null,
    imageTexture: null,
    edgeTexture: null,
    isProcessing: false,
    hasLoaded: false,
    sketchMode: 1.0,
    darkenBg: 0.9,
  }),
}));