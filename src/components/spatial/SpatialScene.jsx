import React, { useEffect, useRef } from 'react';
import { useSpatial3D } from './Spatial3DContainer';

export function SpatialScene({ id, children, className = '', index = 0 }) {
  const containerRef = useRef(null);
  const highlightRef = useRef(null);
  const { registerScene, unregisterScene, isMobile, isReducedMotion } = useSpatial3D();

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return undefined;

    const sceneId = id || `scene-${index}`;

    const onSleep = () => {
      if (!containerRef.current) return;
      const el = containerRef.current;
      el.style.transform = 'none';
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.zIndex = '10';
      el.style.willChange = 'auto';
      if (highlightRef.current) {
        highlightRef.current.style.opacity = '0';
      }
    };

    const onUpdate = (rect, vh, mobile, reduced) => {
      if (!containerRef.current) return;
      if (reduced) {
        onSleep();
        return;
      }

      const el = containerRef.current;
      const top = rect.top;
      const bottom = rect.bottom;

      const entryThreshold = vh * 0.85;
      const exitThreshold = vh * 0.15;
      const transitionRange = vh * 0.65;

      const maxTranslateZIncoming = mobile ? -220 : -550;
      const maxTranslateZOutgoing = mobile ? -160 : -340;
      const minScale = mobile ? 0.96 : 0.93;
      const maxRotateX = mobile ? 0.6 : 1.8;
      const maxRotateY = mobile ? 0.4 : 1.0;

      let tz = 0;
      let ty = 0;
      let sc = 1;
      let rx = 0;
      let ry = 0;
      let op = 1;

      if (top > entryThreshold - transitionRange) {
        const distFromFocus = top - (entryThreshold - transitionRange);
        const rawRatio = Math.min(1, Math.max(0, distFromFocus / transitionRange));

        if (rawRatio > 0.05) {
          const ease = rawRatio * rawRatio * (3 - 2 * rawRatio);
          tz = maxTranslateZIncoming * ease;
          sc = 1 - (1 - minScale) * ease;
          op = Math.max(0, 1 - ease * 1.05);
          rx = maxRotateX * ease;
          ry = -maxRotateY * ease;
          ty = 32 * ease;
        }
      } else if (bottom < exitThreshold + transitionRange) {
        const distFromFocus = exitThreshold + transitionRange - bottom;
        const rawRatio = Math.min(1, Math.max(0, distFromFocus / transitionRange));

        if (rawRatio > 0.05) {
          const ease = rawRatio * rawRatio * (3 - 2 * rawRatio);
          tz = maxTranslateZOutgoing * ease;
          sc = 1 - (1 - minScale) * ease;
          op = Math.max(0, 1 - ease * 1.05);
          rx = -maxRotateX * ease;
          ry = maxRotateY * ease;
          ty = -22 * ease;
        }
      }

      const isInFocus = tz === 0 && ty === 0 && sc === 1;
      const isTransitioning = op < 0.92 || tz < -90;

      el.style.transform = isInFocus
        ? 'translate3d(0px, 0px, 0px) scale(1)'
        : `translate3d(0px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) scale(${sc.toFixed(3)}) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      el.style.opacity = op.toFixed(3);
      el.style.pointerEvents = isTransitioning ? 'none' : 'auto';
      el.style.zIndex = isTransitioning ? '1' : '10';
      el.style.willChange = isInFocus ? 'auto' : 'transform, opacity';

      if (highlightRef.current) {
        if (op < 0.98 && op > 0.05) {
          highlightRef.current.style.opacity = '1';
          highlightRef.current.style.background =
            tz < -150
              ? 'radial-gradient(ellipse at 50% 50%, rgba(244, 63, 94, 0.06) 0%, transparent 70%)'
              : 'radial-gradient(ellipse at 50% 50%, rgba(251, 113, 133, 0.04) 0%, transparent 70%)';
        } else {
          highlightRef.current.style.opacity = '0';
        }
      }
    };

    registerScene(sceneId, index, node, onUpdate, onSleep);
    return () => {
      unregisterScene(sceneId);
    };
  }, [id, index, registerScene, unregisterScene]);

  return (
    <div
      ref={containerRef}
      id={id}
      className={`spatial-scene-wrapper relative w-full ${className}`}
      style={{
        perspective: isReducedMotion ? 'none' : isMobile ? '1000px' : '1400px',
        perspectiveOrigin: '50% 50%',
        transformStyle: 'preserve-3d',
        backfaceVisibility: 'hidden',
      }}
    >
      {/* Subtle Spatial Lighting Highlight during section entry/exit */}
      {!isReducedMotion && (
        <div
          ref={highlightRef}
          className="absolute inset-0 pointer-events-none transition-opacity duration-300 rounded-3xl z-20"
          style={{ opacity: 0 }}
        />
      )}
      {children}
    </div>
  );
}

export default SpatialScene;
