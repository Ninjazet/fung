'use client';

import { useCallback } from 'react';
import { useSketchStore } from '@/store/sketchStore';

interface OverlayProps {
  onReset: () => void;
}

export function Overlay({ onReset }: OverlayProps) {
  const { hasLoaded, isProcessing } = useSketchStore();

  return (
    <>
      {/* Top-left: title */}
      <div className="title-block">
        <span className="title-main">living sketchbook</span>
        <span className="title-sub">bio-organic canvas</span>
      </div>

      {/* Top-right: status + reset */}
      {hasLoaded && (
        <div className="controls-block">
          <button className="reset-btn" onClick={onReset}>
            ↺ new sketch
          </button>
          <span className="status-dot" />
          <span className="status-text">breathing</span>
        </div>
      )}

      {/* Bottom: hint */}
      {hasLoaded && (
        <div className="hint-block">
          <span className="hint-text hint-mouse">move cursor to disturb</span>
          <span className="hint-text hint-touch">touch screen to disturb</span>
        </div>
      )}

      {/* Processing overlay */}
      {isProcessing && (
        <div className="processing-overlay">
          <div className="processing-text">
            <span className="proc-line">detecting edges&nbsp;&nbsp;&nbsp;</span>
            <span className="proc-line" style={{ animationDelay: '0.3s' }}>
              mapping mycelium&nbsp;
            </span>
            <span className="proc-line" style={{ animationDelay: '0.6s' }}>
              breathing life&nbsp;&nbsp;&nbsp;&nbsp;
            </span>
          </div>
        </div>
      )}

      <style jsx>{`
        .title-block {
          position: fixed;
          top: 24px;
          left: 28px;
          z-index: 20;
          display: flex;
          flex-direction: column;
          gap: 4px;
          mix-blend-mode: screen;
        }

        .title-main {
          font-family: 'Courier New', monospace;
          font-size: 11px;
          letter-spacing: 0.3em;
          text-transform: lowercase;
          color: rgba(140, 190, 140, 0.55);
        }

        .title-sub {
          font-family: 'Courier New', monospace;
          font-size: 9px;
          letter-spacing: 0.25em;
          text-transform: uppercase;
          color: rgba(80, 120, 80, 0.35);
        }

        .controls-block {
          position: fixed;
          top: 24px;
          right: 28px;
          z-index: 20;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .reset-btn {
          background: none;
          border: 1px solid rgba(100, 160, 100, 0.3);
          color: rgba(140, 200, 130, 0.6);
          font-family: 'Courier New', monospace;
          font-size: 10px;
          letter-spacing: 0.15em;
          padding: 6px 12px;
          cursor: pointer;
          transition: all 0.3s;
          text-transform: lowercase;
        }

        .reset-btn:hover {
          border-color: rgba(100, 200, 120, 0.6);
          color: rgba(160, 230, 150, 0.9);
          background: rgba(40, 80, 40, 0.2);
        }

        .status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: rgba(80, 200, 100, 0.7);
          box-shadow: 0 0 8px rgba(80, 200, 100, 0.5);
          animation: pulse-dot 2s ease-in-out infinite;
        }

        @keyframes pulse-dot {
          0%, 100% { opacity: 0.7; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.3); }
        }

        .status-text {
          font-family: 'Courier New', monospace;
          font-size: 9px;
          letter-spacing: 0.2em;
          text-transform: lowercase;
          color: rgba(80, 160, 80, 0.45);
        }

        .hint-block {
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 20;
        }

        .hint-text {
          font-family: 'Courier New', monospace;
          font-size: 9px;
          letter-spacing: 0.25em;
          text-transform: lowercase;
          color: rgba(80, 120, 80, 0.3);
        }

        /* Touch vs mouse hint */
        .hint-touch { display: none; }
        @media (pointer: coarse) {
          .hint-mouse { display: none; }
          .hint-touch { display: block; }
        }

        /* Processing overlay */
        .processing-overlay {
          position: fixed;
          inset: 0;
          z-index: 30;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }

        .processing-text {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .proc-line {
          font-family: 'Courier New', monospace;
          font-size: 11px;
          letter-spacing: 0.2em;
          color: rgba(120, 200, 120, 0.7);
          animation: blink-line 1.4s ease-in-out infinite;
          display: block;
        }

        @keyframes blink-line {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.9; }
        }

        /* Mobile responsive */
        @media (max-width: 480px) {
          .title-block {
            top: 16px;
            left: 16px;
          }

          .controls-block {
            top: 16px;
            right: 16px;
            gap: 8px;
          }

          .reset-btn {
            font-size: 9px;
            padding: 8px 10px;
            min-height: 36px;
          }

          .hint-block {
            bottom: 16px;
          }

          .proc-line {
            font-size: 10px;
            letter-spacing: 0.15em;
          }
        }
      `}</style>
    </>
  );
}
