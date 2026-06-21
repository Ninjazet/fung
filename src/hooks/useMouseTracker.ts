'use client';

import { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';

interface MouseData {
  position: THREE.Vector2;   // NDC [-1, 1]
  uv: THREE.Vector2;         // [0, 1]
  velocity: number;
  rawX: number;
  rawY: number;
}

/**
 * Tracks mouse position in:
 *  - NDC space (for shader uniforms)
 *  - UV space (for texture sampling)
 *  - velocity (for mouse-driven effects intensity)
 *
 * Returns refs (not state) to avoid React re-renders on every frame.
 */
export function useMouseTracker(containerRef?: React.RefObject<HTMLElement>) {
  const mouseRef = useRef<MouseData>({
    position: new THREE.Vector2(0, 0),
    uv: new THREE.Vector2(0.5, 0.5),
    velocity: 0,
    rawX: 0,
    rawY: 0,
  });

  const prevPositionRef = useRef({ x: 0, y: 0 });
  const velocityDecayRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const target = containerRef?.current ?? document.documentElement;
      const rect = target.getBoundingClientRect
        ? (target as HTMLElement).getBoundingClientRect()
        : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const w = rect.width;
      const h = rect.height;

      // Normalized device coordinates [-1, 1]
      const ndcX = (x / w) * 2 - 1;
      const ndcY = -((y / h) * 2 - 1); // flip Y

      // UV space [0, 1]
      const uvX = x / w;
      const uvY = 1 - y / h;

      // Velocity as displacement magnitude
      const dx = x - prevPositionRef.current.x;
      const dy = y - prevPositionRef.current.y;
      const vel = Math.min(Math.sqrt(dx * dx + dy * dy) / 20, 1);

      mouseRef.current.position.set(ndcX, ndcY);
      mouseRef.current.uv.set(uvX, uvY);
      mouseRef.current.velocity = vel;
      mouseRef.current.rawX = x;
      mouseRef.current.rawY = y;

      prevPositionRef.current = { x, y };

      // Decay velocity over time
      if (velocityDecayRef.current) clearTimeout(velocityDecayRef.current);
      velocityDecayRef.current = setTimeout(() => {
        mouseRef.current.velocity *= 0.5;
      }, 100);
    },
    [containerRef]
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) {
        handleMouseMove(touch as unknown as MouseEvent);
      }
    },
    [handleMouseMove]
  );

  useEffect(() => {
    const el = containerRef?.current ?? window;
    el.addEventListener('mousemove', handleMouseMove as EventListener);
    el.addEventListener('touchmove', handleTouchMove as EventListener, { passive: true });

    return () => {
      el.removeEventListener('mousemove', handleMouseMove as EventListener);
      el.removeEventListener('touchmove', handleTouchMove as EventListener);
      if (velocityDecayRef.current) clearTimeout(velocityDecayRef.current);
    };
  }, [containerRef, handleMouseMove, handleTouchMove]);

  return mouseRef;
}
