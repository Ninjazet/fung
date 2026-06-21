'use client';

import { useState, useCallback } from 'react';
import Script from 'next/script';
import { useGifExport } from '@/hooks/useGifExport';

interface GifExportButtonProps {
  containerRef: React.RefObject<HTMLElement>;
}

const GIF_JS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.js';

export function GifExportButton({ containerRef }: GifExportButtonProps) {
  const { recordGif, isRecording, progress, error } = useGifExport();
  const [scriptReady, setScriptReady] = useState(false);

  const handleClick = useCallback(() => {
    if (!scriptReady || isRecording) return;
    const canvas = containerRef.current?.querySelector('canvas') ?? null;
    recordGif(canvas, { durationSeconds: 8, fps: 12 });
  }, [scriptReady, isRecording, containerRef, recordGif]);

  return (
    <>
      <Script
        src={GIF_JS_CDN}
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
      />

      <div className="gif-export-wrap">
        {error && <span className="gif-error">{error}</span>}

        <button
          className="gif-export-btn"
          onClick={handleClick}
          disabled={!scriptReady || isRecording}
          title="Record an 8s GIF of the living canvas"
        >
          {isRecording
            ? `● recording ${Math.round(progress * 100)}%`
            : '◎ export gif (8s)'}
        </button>
      </div>

      <style jsx>{`
        .gif-export-wrap {
          position: fixed;
          bottom: 24px;
          right: 28px;
          z-index: 20;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 8px;
        }

        .gif-error {
          font-family: 'Courier New', monospace;
          font-size: 10px;
          color: rgba(230, 140, 120, 0.85);
          background: rgba(20, 5, 5, 0.85);
          border: 1px solid rgba(200, 80, 60, 0.4);
          padding: 6px 10px;
          max-width: 220px;
          text-align: right;
        }

        .gif-export-btn {
          background: rgba(6, 14, 8, 0.85);
          border: 1px solid rgba(100, 160, 100, 0.3);
          color: rgba(150, 210, 140, 0.75);
          font-family: 'Courier New', monospace;
          font-size: 10px;
          letter-spacing: 0.12em;
          padding: 8px 14px;
          cursor: pointer;
          transition: all 0.3s;
          text-transform: lowercase;
          min-width: 140px;
          text-align: center;
        }
        .gif-export-btn:hover:not(:disabled) {
          border-color: rgba(100, 200, 120, 0.6);
          color: rgba(170, 230, 150, 0.95);
          background: rgba(20, 50, 25, 0.9);
        }
        .gif-export-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        /* Mobile responsive */
        @media (max-width: 480px) {
          .gif-export-wrap {
            bottom: 16px;
            right: 16px;
          }

          .gif-export-btn {
            font-size: 9px;
            padding: 9px 12px;
            min-width: 120px;
            min-height: 36px;
          }

          .gif-error {
            font-size: 9px;
            max-width: 160px;
          }
        }
      `}</style>
    </>
  );
}