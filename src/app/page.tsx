'use client';

import { useRef, useCallback } from 'react';
import { Scene } from '@/components/Canvas/Scene';
import { UploadZone } from '@/components/UI/UploadZone';
import { Overlay } from '@/components/UI/Overlay';
import { GifExportButton } from '@/components/UI/GifExportButton';
import { useSketchStore } from '@/store/sketchStore';

export default function Home() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { hasLoaded, reset } = useSketchStore();

  const handleReset = useCallback(() => {
    reset();
  }, [reset]);

  return (
    <main ref={containerRef} className="root">
      {/* WebGL canvas fills viewport */}
      <div className="canvas-wrapper">
        <Scene containerRef={containerRef} />
      </div>

      {/* Upload prompt — shown until image is loaded */}
      {!hasLoaded && <UploadZone />}

      {/* Persistent UI overlay */}
      <Overlay onReset={handleReset} />

      {/* GIF export — only useful once something is alive on screen */}
      {hasLoaded && <GifExportButton containerRef={containerRef} />}

      <style jsx>{`
        .root {
          position: fixed;
          inset: 0;
          overflow: hidden;
          background: #020805;
          cursor: crosshair;
        }

        .canvas-wrapper {
          position: absolute;
          inset: 0;
          z-index: 1;
        }
      `}</style>
    </main>
  );
}