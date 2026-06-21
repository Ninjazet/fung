'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useImageUpload } from '@/hooks/useImageUpload';
import { useSketchStore } from '@/store/sketchStore';

export function UploadZone() {
  const { onDrop } = useImageUpload();
  const { isProcessing } = useSketchStore();
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDrop = useCallback(
    (files: File[]) => {
      setIsDragActive(false);
      onDrop(files);
    },
    [onDrop]
  );

  const { getRootProps, getInputProps } = useDropzone({
    onDrop: handleDrop,
    onDragEnter: () => setIsDragActive(true),
    onDragLeave: () => setIsDragActive(false),
    accept: { 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'] },
    multiple: false,
    disabled: isProcessing,
  });

  return (
    <div className="upload-wrapper">
      <div
        {...getRootProps()}
        className={`upload-zone ${isDragActive ? 'active' : ''} ${isProcessing ? 'processing' : ''}`}
      >
        <input {...getInputProps()} />

        <div className="upload-content">
          {isProcessing ? (
            <>
              <div className="processing-orb" />
              <p className="upload-label">extracting life&hellip;</p>
            </>
          ) : (
            <>
              <div className="upload-icon">
                <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M8 44 C8 44 16 36 24 40 C32 44 36 28 44 24 C52 20 56 32 56 32"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    fill="none"
                    className="upload-curve"
                  />
                  <circle cx="32" cy="32" r="20" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
                  <line x1="32" y1="22" x2="32" y2="42" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="24" y1="30" x2="32" y2="22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="40" y1="30" x2="32" y2="22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>

              <p className="upload-label">
                {isDragActive ? 'release to bring it alive' : (
                  <>
                    <span className="label-drop">drop a sketch here</span>
                    <span className="label-tap">tap to upload a sketch</span>
                  </>
                )}
              </p>
              <p className="upload-sub">
                <span className="sub-drag">PNG · JPG · painted or drawn</span>
                <span className="sub-tap">PNG · JPG · tap to choose a photo</span>
              </p>

              <div className="upload-corner tl" />
              <div className="upload-corner tr" />
              <div className="upload-corner bl" />
              <div className="upload-corner br" />
            </>
          )}
        </div>
      </div>

      <style jsx>{`
        .upload-wrapper {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10;
          pointer-events: none;
        }

        .upload-zone {
          pointer-events: all;
          width: min(480px, 90vw);
          aspect-ratio: 1.2;
          background: rgba(4, 8, 5, 0.85);
          border: 1px solid rgba(80, 140, 90, 0.25);
          cursor: pointer;
          position: relative;
          transition: border-color 0.4s ease, background 0.4s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .upload-zone::before {
          content: '';
          position: absolute;
          inset: -1px;
          background: linear-gradient(
            135deg,
            rgba(80, 160, 80, 0.15) 0%,
            transparent 40%,
            transparent 60%,
            rgba(40, 100, 60, 0.1) 100%
          );
          pointer-events: none;
        }

        .upload-zone.active {
          border-color: rgba(100, 200, 120, 0.6);
          background: rgba(4, 14, 8, 0.92);
        }

        .upload-zone.active::before {
          background: linear-gradient(
            135deg,
            rgba(80, 200, 100, 0.25) 0%,
            transparent 50%
          );
        }

        .upload-zone.processing {
          pointer-events: none;
          border-color: rgba(100, 200, 120, 0.4);
        }

        .upload-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 40px;
        }

        .upload-icon {
          width: 56px;
          height: 56px;
          color: rgba(140, 200, 140, 0.6);
          transition: color 0.3s;
        }

        .upload-zone.active .upload-icon {
          color: rgba(140, 220, 140, 0.9);
        }

        .upload-curve {
          stroke-dasharray: 60;
          stroke-dashoffset: 60;
          animation: draw-curve 1.2s ease forwards 0.2s;
        }

        @keyframes draw-curve {
          to { stroke-dashoffset: 0; }
        }

        .upload-label {
          font-family: 'Courier New', monospace;
          font-size: 13px;
          letter-spacing: 0.15em;
          text-transform: lowercase;
          color: rgba(190, 220, 180, 0.7);
          margin: 0;
        }

        .upload-sub {
          font-family: 'Courier New', monospace;
          font-size: 10px;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: rgba(100, 140, 100, 0.45);
          margin: 0;
        }

        /* Corner brackets */
        .upload-corner {
          position: absolute;
          width: 12px;
          height: 12px;
          border-color: rgba(100, 180, 110, 0.5);
          border-style: solid;
        }
        .upload-corner.tl { top: 8px; left: 8px; border-width: 1px 0 0 1px; }
        .upload-corner.tr { top: 8px; right: 8px; border-width: 1px 1px 0 0; }
        .upload-corner.bl { bottom: 8px; left: 8px; border-width: 0 0 1px 1px; }
        .upload-corner.br { bottom: 8px; right: 8px; border-width: 0 1px 1px 0; }

        /* Processing orb */
        .processing-orb {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 1px solid rgba(100, 200, 120, 0.4);
          border-top-color: rgba(100, 200, 120, 0.9);
          animation: spin 1.2s linear infinite;
          box-shadow: 0 0 12px rgba(80, 180, 100, 0.3);
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* Touch vs mouse text */
        .label-tap, .sub-tap { display: none; }

        @media (pointer: coarse) {
          .label-drop, .sub-drag { display: none; }
          .label-tap, .sub-tap   { display: inline; }
        }

        /* Mobile layout */
        @media (max-width: 480px) {
          .upload-zone {
            aspect-ratio: auto;
            width: min(380px, 90vw);
            padding: 0;
          }

          .upload-content {
            padding: 28px 24px;
            gap: 12px;
          }

          .upload-icon {
            width: 44px;
            height: 44px;
          }

          .upload-label {
            font-size: 12px;
          }
        }

        @media (max-width: 360px) {
          .upload-content {
            padding: 22px 16px;
            gap: 10px;
          }

          .upload-icon {
            width: 36px;
            height: 36px;
          }

          .upload-label {
            font-size: 11px;
          }
        }
      `}</style>
    </div>
  );
}
