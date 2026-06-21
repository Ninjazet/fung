'use client';

import { useState, useCallback, useRef } from 'react';

/**
 * gif.js is loaded globally via CDN <script> tag (see GifExportButton.tsx),
 * NOT as an npm/ESM import — see notes there for why.
 */
interface GifJsInstance {
  on: (event: 'progress' | 'finished', cb: (arg: any) => void) => void;
  addFrame: (image: CanvasImageSource, options?: { delay?: number; copy?: boolean }) => void;
  render: () => void;
}

interface GifJsConstructor {
  new (options: {
    workers?: number;
    quality?: number;
    width?: number;
    height?: number;
    workerScript?: string;
  }): GifJsInstance;
}

declare global {
  interface Window {
    GIF?: GifJsConstructor;
  }
}

const GIF_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js';

/**
 * CRITICAL FIX: gif.js's `workerScript` option does `new Worker(url)`.
 * Browsers block creating a Worker directly from a cross-origin URL
 * (the CDN), so the render silently hangs forever — symptom: progress
 * gets stuck exactly at 50% (the boundary between capture and encode).
 *
 * Fix: fetch the worker script text ourselves, wrap it in a same-origin
 * `blob:` URL, and hand THAT to gif.js. Workers created from blob: URLs
 * are always allowed regardless of where the text came from.
 *
 * Fetched once and cached for the lifetime of the page.
 */
let cachedWorkerBlobUrl: string | null = null;

async function getWorkerBlobUrl(): Promise<string> {
  if (cachedWorkerBlobUrl) return cachedWorkerBlobUrl;
  const res = await fetch(GIF_WORKER_CDN);
  if (!res.ok) throw new Error(`Failed to fetch gif.worker.js: ${res.status}`);
  const text = await res.text();
  const blob = new Blob([text], { type: 'application/javascript' });
  cachedWorkerBlobUrl = URL.createObjectURL(blob);
  return cachedWorkerBlobUrl;
}

export interface GifExportOptions {
  durationSeconds?: number;
  fps?: number;
  quality?: number;
  maxWidth?: number;
}

export function useGifExport() {
  const [isRecording, setIsRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef(false);

  const recordGif = useCallback(
    async (canvas: HTMLCanvasElement | null, options: GifExportOptions = {}) => {
      if (!canvas) {
        console.warn('[LiveSketch] No canvas found to record.');
        return;
      }
      if (!window.GIF) {
        console.warn('[LiveSketch] gif.js has not finished loading yet — try again in a moment.');
        return;
      }

      setError(null);
      setIsRecording(true);
      setProgress(0);
      cancelRef.current = false;

      let workerBlobUrl: string;
      try {
        workerBlobUrl = await getWorkerBlobUrl();
      } catch (err) {
        console.error('[LiveSketch] Could not load gif.js worker:', err);
        setError('Could not load GIF encoder. Check your connection and try again.');
        setIsRecording(false);
        return;
      }

      const {
        durationSeconds = 8,
        fps = 12,
        quality = 10,
        maxWidth = 480,
      } = options;

      const aspect    = canvas.height / canvas.width;
      const outWidth  = Math.min(canvas.width, maxWidth);
      const outHeight = Math.round(outWidth * aspect);

      return new Promise<void>((resolve) => {
        const gif = new window.GIF!({
          workers: 2,
          quality,
          width: outWidth,
          height: outHeight,
          workerScript: workerBlobUrl,
        });

        const totalFrames = Math.round(durationSeconds * fps);
        const frameDelay   = 1000 / fps;
        let frameCount     = 0;

        // Safety net: if the worker hangs for any other reason, don't
        // leave the UI stuck forever — surface an error and reset.
        const stallTimeout = setTimeout(() => {
          console.error('[LiveSketch] GIF encoding timed out.');
          setError('GIF export timed out. Try a shorter duration or reload the page.');
          setIsRecording(false);
          setProgress(0);
          resolve();
        }, 30000);

        gif.on('progress', (p: number) => setProgress(0.5 + p * 0.5));

        gif.on('finished', (blob: Blob) => {
          clearTimeout(stallTimeout);
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `living-sketchbook-${Date.now()}.gif`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          setIsRecording(false);
          setProgress(0);
          resolve();
        });

        const captureFrame = () => {
          if (cancelRef.current) {
            clearTimeout(stallTimeout);
            setIsRecording(false);
            setProgress(0);
            resolve();
            return;
          }

          gif.addFrame(canvas, { delay: frameDelay, copy: true });
          frameCount++;
          setProgress((frameCount / totalFrames) * 0.5);

          if (frameCount < totalFrames) {
            setTimeout(captureFrame, frameDelay);
          } else {
            gif.render();
          }
        };

        captureFrame();
      });
    },
    []
  );

  const cancelRecording = useCallback(() => {
    cancelRef.current = true;
  }, []);

  return { recordGif, cancelRecording, isRecording, progress, error };
}