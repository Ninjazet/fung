import * as THREE from 'three';

export interface SketchState {
  imageFile: File | null;
  imageUrl: string | null;
  imageTexture: THREE.Texture | null;
  edgeTexture: THREE.Texture | null;
  isProcessing: boolean;
  hasLoaded: boolean;
  setImageFile: (file: File) => void;
  setImageUrl: (url: string) => void;
  setImageTexture: (texture: THREE.Texture) => void;
  setEdgeTexture: (texture: THREE.Texture) => void;
  setIsProcessing: (v: boolean) => void;
  setHasLoaded: (v: boolean) => void;
  reset: () => void;
}

export interface MouseState {
  x: number;
  y: number;
  normalizedX: number;
  normalizedY: number;
  velocity: number;
}

export interface OrganicUniforms {
  uTime: { value: number };
  uTexture: { value: THREE.Texture | null };
  uEdgeTexture: { value: THREE.Texture | null };
  uMouse: { value: THREE.Vector2 };
  uResolution: { value: THREE.Vector2 };
  uBreathScale: { value: number };
  uGlitchIntensity: { value: number };
  uMyceliumDensity: { value: number };
  uGlowColor: { value: THREE.Color };
  uAberrationStrength: { value: number };
}

export interface ParticleUniforms {
  uTime: { value: number };
  uEdgeTexture: { value: THREE.Texture | null };
  uMouse: { value: THREE.Vector2 };
  uMouseVelocity: { value: number };
  uParticleSize: { value: number };
  uFlowSpeed: { value: number };
}

export interface EdgeDetectionOptions {
  threshold: number;
  blurRadius: number;
  edgeStrength: number;
  invertEdges: boolean;
}

export interface SceneConfig {
  breathSpeed: number;
  breathScale: number;
  myceliumDensity: number;
  glitchIntensity: number;
  particleCount: number;
  particleSize: number;
  glowIntensity: number;
  aberrationStrength: number;
  grainAmount: number;
  bloomRadius: number;
  bloomIntensity: number;
  scanlines: boolean;
}
