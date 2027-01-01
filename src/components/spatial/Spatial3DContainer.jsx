import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

// Spatial 3D Context for sharing camera state and scene registration with child scenes
const Spatial3DContext = createContext({
  viewportHeight: 800,
  isMobile: false,
  isReducedMotion: false,
  activeSceneIndex: 0,
  registerScene: () => {},
  unregisterScene: () => {},
});

export const useSpatial3D = () => useContext(Spatial3DContext);

export function Spatial3DContainer({ children, perspective = 1400 }) {
  const [viewportHeight, setViewportHeight] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 800
  );
  const [isMobile, setIsMobile] = useState(false);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);

  const scenesRef = useRef([]);
  const observerRef = useRef(null);
  const targetScrollRef = useRef(0);
  const currentScrollRef = useRef(0);
  const rafIdRef = useRef(null);
  const activeSceneIdxRef = useRef(0);

  const bgLayer1Ref = useRef(null);
  const bgLayer2Ref = useRef(null);
  const bgLayer3Ref = useRef(null);
  const bgLayer4Ref = useRef(null);

  const isMobileRef = useRef(isMobile);
  const isReducedRef = useRef(isReducedMotion);
  const vhRef = useRef(viewportHeight);

  // Check preferences and screen dimensions
  useEffect(() => {
    const checkMedia = () => {
      const mobile = window.innerWidth < 768;
      const reduced =
        Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const vh = window.innerHeight || 800;
      isMobileRef.current = mobile;
      isReducedRef.current = reduced;
      vhRef.current = vh;
      setIsMobile(mobile);
      setIsReducedMotion(reduced);
      setViewportHeight(vh);
    };

    checkMedia();
    window.addEventListener('resize', checkMedia, { passive: true });
    return () => window.removeEventListener('resize', checkMedia);
  }, []);

  const applyFrameRef = useRef(null);

  // On-demand Smooth Scroll Loop + 3-Section Active Window (prev, current, next)
  useEffect(() => {
    const runFrame = () => {
      const lerpFactor = isMobileRef.current || isReducedRef.current ? 0.28 : 0.16;
      const diff = targetScrollRef.current - currentScrollRef.current;
      const settling = Math.abs(diff) > 0.25;

      if (settling) {
        currentScrollRef.current += diff * lerpFactor;
      } else {
        currentScrollRef.current = targetScrollRef.current;
      }

      const scrollVal = currentScrollRef.current;
      const vh = vhRef.current || window.innerHeight || 800;
      const mobile = isMobileRef.current;
      const reduced = isReducedRef.current;

      // Update background parallax layers directly on DOM
      if (!reduced) {
        if (bgLayer1Ref.current) {
          bgLayer1Ref.current.style.transform = `translate3d(0, ${(-scrollVal * 0.05).toFixed(1)}px, -600px) scale(1.4)`;
        }
        if (bgLayer2Ref.current) {
          bgLayer2Ref.current.style.transform = `translate3d(0, ${(-scrollVal * 0.12).toFixed(1)}px, -400px) rotateX(15deg) scale(1.3)`;
        }
        if (bgLayer3Ref.current) {
          bgLayer3Ref.current.style.transform = `translate3d(0, ${(-scrollVal * 0.22).toFixed(1)}px, -250px) scale(1.2)`;
        }
        if (bgLayer4Ref.current) {
          bgLayer4Ref.current.style.transform = `translate3d(0, ${(-scrollVal * 0.35).toFixed(1)}px, -120px)`;
        }
      }

      const scenes = scenesRef.current;
      if (scenes.length > 0) {
        const hasIO = Boolean(observerRef.current);

        // 1. Batch-read getBoundingClientRect() ONLY for scenes near the viewport
        const measuredRects = new Array(scenes.length).fill(null);
        for (let i = 0; i < scenes.length; i++) {
          const s = scenes[i];
          if (s.node && (!hasIO || s.isNear)) {
            measuredRects[i] = s.node.getBoundingClientRect();
          }
        }

        // 2. Identify the currently displayed section among measured candidates
        const viewportCenter = vh / 2;
        let closestIdx = activeSceneIdxRef.current;
        let minDistance = Infinity;

        for (let i = 0; i < scenes.length; i++) {
          const rect = measuredRects[i];
          if (!rect) continue;
          const sceneCenter = rect.top + rect.height / 2;
          const dist = Math.abs(viewportCenter - sceneCenter);
          if (dist < minDistance) {
            minDistance = dist;
            closestIdx = i;
          }
        }

        if (closestIdx >= scenes.length) {
          closestIdx = Math.max(0, scenes.length - 1);
        }

        if (closestIdx !== activeSceneIdxRef.current) {
          activeSceneIdxRef.current = closestIdx;
          setActiveSceneIndex(closestIdx);
        }

        // 3. Only animate the 3-section window: [prev, current, next]
        // (plus any visible scene on ultra-tall viewports so nothing on-screen stays frozen)
        for (let i = 0; i < scenes.length; i++) {
          const s = scenes[i];
          const rect = measuredRects[i];
          const inThreeSectionWindow = Math.abs(i - closestIdx) <= 1;
          const actuallyOnScreen = rect ? rect.bottom > 0 && rect.top < vh : false;

          if ((inThreeSectionWindow || actuallyOnScreen) && rect && s.onUpdate) {
            s.isSleeping = false;
            s.onUpdate(rect, vh, mobile, reduced);
          } else if (!s.isSleeping && s.onSleep) {
            s.isSleeping = true;
            s.onSleep();
          }
        }
      }

      if (settling && !reduced) {
        rafIdRef.current = requestAnimationFrame(runFrame);
      } else {
        rafIdRef.current = null;
      }
    };

    applyFrameRef.current = () => {
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(runFrame);
      }
    };

    // Observe scenes within ~40% viewport margin so distant sections incur zero rect reads
    if ('IntersectionObserver' in window) {
      observerRef.current = new IntersectionObserver(
        (entries) => {
          let changed = false;
          for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            const scene = scenesRef.current.find((s) => s.node === entry.target);
            if (scene && scene.isNear !== entry.isIntersecting) {
              scene.isNear = entry.isIntersecting;
              changed = true;
            }
          }
          if (changed && applyFrameRef.current) {
            applyFrameRef.current();
          }
        },
        { root: null, rootMargin: '40% 0px' }
      );

      scenesRef.current.forEach((s) => {
        if (s.node) observerRef.current.observe(s.node);
      });
    }

    const handleScroll = () => {
      targetScrollRef.current = window.scrollY || window.pageYOffset || 0;
      if (isReducedRef.current) {
        currentScrollRef.current = targetScrollRef.current;
      }
      applyFrameRef.current();
    };

    targetScrollRef.current = window.scrollY || window.pageYOffset || 0;
    currentScrollRef.current = targetScrollRef.current;
    runFrame();

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  const registerScene = useCallback((id, index, node, onUpdate, onSleep) => {
    if (!node) return;
    const existing = scenesRef.current.find((s) => s.id === id);
    if (existing) {
      if (existing.node && existing.node !== node && observerRef.current) {
        observerRef.current.unobserve(existing.node);
      }
      existing.index = index;
      existing.node = node;
      existing.onUpdate = onUpdate;
      existing.onSleep = onSleep;
    } else {
      const rect = node.getBoundingClientRect();
      const vh = vhRef.current || window.innerHeight || 800;
      const isInitiallyNear = rect.bottom >= -vh * 0.4 && rect.top <= vh * 1.4;
      scenesRef.current.push({
        id,
        index,
        node,
        onUpdate,
        onSleep,
        isNear: !observerRef.current || isInitiallyNear,
        isSleeping: false,
      });
    }

    // Keep scenes ordered top-to-bottom by index so [prev, current, next] is exact
    scenesRef.current.sort((a, b) => a.index - b.index);

    if (observerRef.current) {
      observerRef.current.observe(node);
    }
    if (applyFrameRef.current) {
      applyFrameRef.current();
    }
  }, []);

  const unregisterScene = useCallback((id) => {
    const target = scenesRef.current.find((s) => s.id === id);
    if (target?.node && observerRef.current) {
      observerRef.current.unobserve(target.node);
    }
    scenesRef.current = scenesRef.current.filter((s) => s.id !== id);
  }, []);

  const contextValue = useMemo(
    () => ({
      viewportHeight,
      isMobile,
      isReducedMotion,
      activeSceneIndex,
      registerScene,
      unregisterScene,
    }),
    [viewportHeight, isMobile, isReducedMotion, activeSceneIndex, registerScene, unregisterScene]
  );

  return (
    <Spatial3DContext.Provider value={contextValue}>
      <div className="spatial-environment relative w-full overflow-hidden">
        {/* =========================================================
            BACKGROUND DEPTH SYSTEM (PARALLAX LAYERS)
        ========================================================= */}
        {!isReducedMotion && (
          <div
            className="spatial-background-system fixed inset-0 pointer-events-none z-0 overflow-hidden"
            style={{
              perspective: isMobile ? '1000px' : `${perspective}px`,
              perspectiveOrigin: '50% 50%',
              transformStyle: 'preserve-3d',
            }}
          >
            {/* LAYER 1: Far Background Dynamic Gradient */}
            <div
              ref={bgLayer1Ref}
              className="absolute inset-0 transition-colors duration-1000"
              style={{
                transform: 'translate3d(0, 0px, -600px) scale(1.4)',
                background:
                  activeSceneIndex === 0
                    ? 'radial-gradient(ellipse at 70% 30%, rgba(254, 205, 211, 0.35), rgba(255, 255, 255, 0.95) 70%)'
                    : activeSceneIndex === 3
                    ? 'radial-gradient(ellipse at 50% 40%, rgba(253, 242, 248, 0.8), rgba(248, 250, 252, 0.98) 70%)'
                    : activeSceneIndex === 5
                    ? 'radial-gradient(ellipse at 40% 60%, rgba(238, 242, 255, 0.6), rgba(255, 255, 255, 0.98) 70%)'
                    : 'radial-gradient(circle at 50% 50%, rgba(255, 241, 242, 0.4), rgba(255, 255, 255, 0.98) 80%)',
              }}
            />

            {/* LAYER 2: Subtle 3D Perspective Depth Grid */}
            <div
              ref={bgLayer2Ref}
              className="absolute inset-[-20%] opacity-25"
              style={{
                transform: 'translate3d(0, 0px, -400px) rotateX(15deg) scale(1.3)',
                backgroundImage: `
                  linear-gradient(to right, rgba(244, 63, 94, 0.08) 1px, transparent 1px),
                  linear-gradient(to bottom, rgba(244, 63, 94, 0.08) 1px, transparent 1px)
                `,
                backgroundSize: '60px 60px',
                maskImage: 'radial-gradient(ellipse 70% 70% at 50% 50%, black 20%, transparent 80%)',
                WebkitMaskImage: 'radial-gradient(ellipse 70% 70% at 50% 50%, black 20%, transparent 80%)',
              }}
            />

            {/* LAYER 3: Ambient Floating Particles */}
            <div
              ref={bgLayer3Ref}
              className="absolute inset-0 opacity-40"
              style={{
                transform: 'translate3d(0, 0px, -250px) scale(1.2)',
              }}
            >
              <div className="absolute top-[15%] left-[20%] w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
              <div className="absolute top-[35%] right-[15%] w-3 h-3 rounded-full bg-amber-400" />
              <div className="absolute top-[60%] left-[10%] w-2.5 h-2.5 rounded-full bg-pink-400" />
              <div className="absolute top-[80%] right-[25%] w-2 h-2 rounded-full bg-rose-500" />
            </div>

            {/* LAYER 4: Soft Decorative Glow Orbs */}
            <div
              ref={bgLayer4Ref}
              className="absolute inset-0"
              style={{
                transform: 'translate3d(0, 0px, -120px)',
              }}
            >
              <div
                className="absolute top-1/4 right-1/4 w-[28rem] h-[28rem] rounded-full transition-opacity duration-1000"
                style={{
                  background: 'radial-gradient(circle, rgba(244, 63, 94, 0.12) 0%, transparent 70%)',
                  opacity: activeSceneIndex % 2 === 0 ? 0.85 : 0.35,
                }}
              />
              <div
                className="absolute bottom-1/3 left-1/5 w-[24rem] h-[24rem] rounded-full transition-opacity duration-1000"
                style={{
                  background: 'radial-gradient(circle, rgba(251, 113, 133, 0.1) 0%, transparent 70%)',
                  opacity: activeSceneIndex % 2 === 1 ? 0.85 : 0.35,
                }}
              />
            </div>
          </div>
        )}

        {/* LAYER 5: Main Content Scenes Plane */}
        <div className="spatial-content-plane relative z-10 w-full">{children}</div>
      </div>
    </Spatial3DContext.Provider>
  );
}

export default Spatial3DContainer;
