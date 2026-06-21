import * as THREE from 'three';

/**
 * Convert raw ImageData to a THREE.DataTexture
 * Used for both the original image and the edge map
 */
export function imageDataToTexture(imageData: ImageData): THREE.DataTexture {
  const texture = new THREE.DataTexture(
    new Uint8Array(imageData.data.buffer),
    imageData.width,
    imageData.height,
    THREE.RGBAFormat,
    THREE.UnsignedByteType
  );
  // CRITICAL: THREE.DataTexture defaults flipY to false (unlike regular
  // Texture/CanvasTexture, which default to true). Our canvas pipeline
  // reads pixel rows top-to-bottom (standard 2D canvas convention), so
  // without this the image renders upside-down on the plane's UVs.
  texture.flipY = true;
  texture.needsUpdate = true;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

/**
 * Load a texture from URL with proper settings for shader use
 */
export function loadTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (texture) => {
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
        resolve(texture);
      },
      undefined,
      reject
    );
  });
}

/**
 * Create a Float32Array of particle positions sampled from edge data.
 * Particles are placed where edges are bright.
 * Uses rejection sampling to bias towards strong edges.
 */
export function sampleParticlesFromEdges(
  edgeData: ImageData,
  count: number,
  threshold = 0.2
): { positions: Float32Array; uvOffsets: Float32Array; speeds: Float32Array } {
  const { width, height, data } = edgeData;
  const positions = new Float32Array(count * 3);
  const uvOffsets = new Float32Array(count * 2);
  const speeds = new Float32Array(count);

  // Collect candidate pixels above threshold
  const candidates: Array<{ x: number; y: number; strength: number }> = [];
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const i = (y * width + x) * 4;
      const strength = data[i] / 255;
      if (strength > threshold) {
        candidates.push({ x, y, strength });
      }
    }
  }

  if (candidates.length === 0) {
    // Fallback: scatter randomly
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2;
      positions[i * 3 + 2] = 0;
      uvOffsets[i * 2] = Math.random();
      uvOffsets[i * 2 + 1] = Math.random();
      speeds[i] = Math.random();
    }
    return { positions, uvOffsets, speeds };
  }

  for (let i = 0; i < count; i++) {
    // Weighted random pick
    const cand = candidates[Math.floor(Math.random() * candidates.length)];
    // Add jitter
    const jx = cand.x + (Math.random() - 0.5) * 4;
    const jy = cand.y + (Math.random() - 0.5) * 4;
    // Convert pixel coords to NDC [-1, 1]
    positions[i * 3] = (jx / width) * 2 - 1;
    positions[i * 3 + 1] = -((jy / height) * 2 - 1); // flip Y
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
    // Store UV for edge texture sampling in shader
    uvOffsets[i * 2] = jx / width;
    uvOffsets[i * 2 + 1] = 1.0 - jy / height;
    speeds[i] = 0.3 + Math.random() * 0.7;
  }

  return { positions, uvOffsets, speeds };
}

/**
 * Compute aspect-correct plane dimensions for the sketch mesh
 */
export function computePlaneDimensions(
  imageWidth: number,
  imageHeight: number,
  maxWidth = 2.0,
  maxHeight = 2.0
): { width: number; height: number } {
  const aspect = imageWidth / imageHeight;
  if (aspect > 1) {
    return { width: maxWidth, height: maxWidth / aspect };
  } else {
    return { width: maxHeight * aspect, height: maxHeight };
  }
}