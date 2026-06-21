import type { EdgeDetectionOptions } from '@/types';

/**
 * EDGE DETECTION RECOMMENDATION:
 * We use a Sobel filter because:
 * - Fast and deterministic on CPU canvas
 * - Produces clean gradient magnitudes (not just binary)
 * - Works beautifully with sketchy/painted art
 * - Gradient data feeds GPU shaders naturally
 * - Can be threshold-controlled for different sketch styles
 *
 * Alternatives considered:
 * - Canny: Better quality but expensive (needs Gaussian blur + NMS)
 * - GPU Sobel shader: Best performance but requires WebGL setup upfront
 * - Luminance extraction: Too simple, misses fine lines
 *
 * For MVP: CPU Sobel → ImageData → THREE.DataTexture
 * For V2:  GPU render pass (full Sobel in fragment shader)
 */

export function sobelEdgeDetect(
  imageData: ImageData,
  options: EdgeDetectionOptions
): ImageData {
  const { threshold, edgeStrength, invertEdges } = options;
  const { width, height, data } = imageData;
  const output = new ImageData(width, height);
  const outData = output.data;

  // Convert to grayscale buffer
  const gray = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    // Luminance-weighted grayscale (human perception)
    gray[i] = r * 0.299 + g * 0.587 + b * 0.114;
  }

  // Sobel kernels
  // Gx detects horizontal edges, Gy detects vertical edges
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;

      // 3x3 neighborhood
      const tl = gray[(y - 1) * width + (x - 1)];
      const tc = gray[(y - 1) * width + x];
      const tr = gray[(y - 1) * width + (x + 1)];
      const ml = gray[y * width + (x - 1)];
      const mr = gray[y * width + (x + 1)];
      const bl = gray[(y + 1) * width + (x - 1)];
      const bc = gray[(y + 1) * width + x];
      const br = gray[(y + 1) * width + (x + 1)];

      // Sobel Gx: [-1 0 1; -2 0 2; -1 0 1]
      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      // Sobel Gy: [-1 -2 -1; 0 0 0; 1 2 1]
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;

      // Gradient magnitude
      let magnitude = Math.sqrt(gx * gx + gy * gy) * edgeStrength;
      magnitude = Math.min(1.0, magnitude);

      // Apply threshold
      if (magnitude < threshold) magnitude = 0;

      if (invertEdges) magnitude = 1.0 - magnitude;

      const pixIdx = idx * 4;
      const val = Math.round(magnitude * 255);
      outData[pixIdx] = val;
      outData[pixIdx + 1] = val;
      outData[pixIdx + 2] = val;
      outData[pixIdx + 3] = 255;
    }
  }

  return output;
}

/**
 * Gaussian blur preprocessing for cleaner edge detection.
 * Reduces noise before Sobel application.
 */
export function gaussianBlur(imageData: ImageData, radius: number): ImageData {
  if (radius <= 0) return imageData;

  const { width, height, data } = imageData;
  const output = new ImageData(width, height);
  const outData = output.data;

  // Simple box blur approximation (fast)
  const size = radius * 2 + 1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0, count = 0;

      for (let ky = -radius; ky <= radius; ky++) {
        for (let kx = -radius; kx <= radius; kx++) {
          const nx = Math.min(Math.max(x + kx, 0), width - 1);
          const ny = Math.min(Math.max(y + ky, 0), height - 1);
          const i = (ny * width + nx) * 4;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          a += data[i + 3];
          count++;
        }
      }

      const i = (y * width + x) * 4;
      outData[i] = r / count;
      outData[i + 1] = g / count;
      outData[i + 2] = b / count;
      outData[i + 3] = a / count;
    }
  }

  return output;
}

/**
 * Full pipeline: load image → blur → Sobel → THREE.DataTexture
 */
export async function processImageToEdges(
  imageUrl: string,
  options: EdgeDetectionOptions,
  maxSize = 1024
): Promise<{ imageData: ImageData; edgeData: ImageData; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Scale down if needed
      let w = img.width;
      let h = img.height;
      if (w > maxSize || h > maxSize) {
        const aspect = w / h;
        if (w > h) { w = maxSize; h = Math.round(maxSize / aspect); }
        else { h = maxSize; w = Math.round(maxSize * aspect); }
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      const rawImageData = ctx.getImageData(0, 0, w, h);

      // Blur then Sobel
      const blurred = gaussianBlur(rawImageData, options.blurRadius);
      const edges = sobelEdgeDetect(blurred, options);

      resolve({ imageData: rawImageData, edgeData: edges, width: w, height: h });
    };
    img.onerror = reject;
    img.src = imageUrl;
  });
}
