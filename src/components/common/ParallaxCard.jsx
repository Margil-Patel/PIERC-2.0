import React, { useRef, useEffect } from 'react';

/**
 * Premium Interactive 3D Parallax & Spotlight Card Wrapper
 * Uses a single shared scroll/IntersectionObserver scheduler and direct DOM style updates
 * for zero-re-render 60fps scrolling and hover tilt.
 */
const DEPTH_SPEEDS = [0.15, 0.25, 0.18, 0.30, 0.20, 0.22];
const HORIZONTAL_DIRECTIONS = [-1, 1, -0.75, 0.75, -0.5, 0.5];

const CONTENT_LAYOUT_CLASS_RE =
  /^(?:(?:sm|md|lg|xl|2xl):)?(?:flex|inline-flex|flex-col|flex-row|flex-wrap|flex-nowrap|items-\S+|justify-\S+|gap(?:-[xy])?-\S+|space-[xy]-\S+)$/;

// Shared scroll & visibility manager across all ParallaxCard instances
const cardRegistry = new Map();
let sharedObserver = null;
let listenersAttached = false;
let sharedRafId = null;

function isReducedMotionPreferred() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}

function applyCardParallaxFromRect(entry, rect, windowHeight, windowWidth) {
  const { node, index } = entry;
  const cardCenterY = rect.top + rect.height / 2;
  const viewportCenterY = windowHeight / 2;
  const distFromCenter = (cardCenterY - viewportCenterY) / (windowHeight / 2);
  const clampedDist = Math.max(-1.5, Math.min(1.5, distFromCenter));

  const isMobile = windowWidth < 640;
  const isTablet = windowWidth >= 640 && windowWidth < 1024;
  const speedMultiplier = isMobile ? 0.25 : isTablet ? 0.6 : 1.0;

  const baseSpeed = DEPTH_SPEEDS[index % DEPTH_SPEEDS.length] * speedMultiplier;
  const hDir = HORIZONTAL_DIRECTIONS[index % HORIZONTAL_DIRECTIONS.length];

  const translateY = -clampedDist * baseSpeed * 105;

  let scale = 1.0;
  if (clampedDist > 0) {
    scale = 0.96 + (1 - Math.min(1, clampedDist)) * 0.065;
  } else {
    scale = 1.025 - Math.min(1, Math.abs(clampedDist)) * 0.045;
  }

  let opacity = 1.0;
  if (clampedDist > 0.5) {
    opacity = Math.max(0.85, 1 - (clampedDist - 0.5) * 0.3);
  }

  const translateX = isMobile ? 0 : hDir * clampedDist * 16 * speedMultiplier;
  const rotateX = isMobile ? 0 : Math.max(-2, Math.min(2, clampedDist * 2));

  node.style.transform = `perspective(1000px) translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, 0px) scale(${scale.toFixed(3)}) rotateX(${rotateX.toFixed(2)}deg)`;
  node.style.opacity = opacity.toFixed(3);
  if (!entry.hasCustomResetTransition) {
    node.style.transition =
      'transform 0.15s cubic-bezier(0.25, 0.1, 0.25, 1), opacity 0.15s ease-out';
  }
}

function flushParallaxBatch() {
  sharedRafId = null;
  if (isReducedMotionPreferred()) return;

  const windowHeight = window.innerHeight || document.documentElement.clientHeight;
  const windowWidth = window.innerWidth || document.documentElement.clientWidth;

  // 1. Batch layout reads for visible, non-hovered cards only
  const pending = [];
  cardRegistry.forEach((entry) => {
    if (entry.isNearViewport && !entry.isHovered && entry.node.isConnected) {
      pending.push({ entry, rect: entry.node.getBoundingClientRect() });
    }
  });

  // 2. Batch DOM style writes
  for (let i = 0; i < pending.length; i++) {
    pending[i].entry.hasCustomResetTransition = false;
    applyCardParallaxFromRect(pending[i].entry, pending[i].rect, windowHeight, windowWidth);
  }
}

function scheduleParallaxBatch() {
  if (sharedRafId === null && typeof window !== 'undefined') {
    sharedRafId = requestAnimationFrame(flushParallaxBatch);
  }
}

function ensureSharedListeners() {
  if (typeof window === 'undefined' || listenersAttached) return;
  listenersAttached = true;

  if ('IntersectionObserver' in window) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        let shouldUpdate = false;
        entries.forEach((ioEntry) => {
          const entry = cardRegistry.get(ioEntry.target);
          if (entry) {
            entry.isNearViewport = ioEntry.isIntersecting;
            if (ioEntry.isIntersecting) shouldUpdate = true;
          }
        });
        if (shouldUpdate) scheduleParallaxBatch();
      },
      { root: null, rootMargin: '250px 0px' }
    );
  }

  window.addEventListener('scroll', scheduleParallaxBatch, { passive: true });
  window.addEventListener('resize', scheduleParallaxBatch, { passive: true });
}

function cleanupSharedListenersIfEmpty() {
  if (cardRegistry.size > 0 || !listenersAttached) return;
  listenersAttached = false;
  window.removeEventListener('scroll', scheduleParallaxBatch);
  window.removeEventListener('resize', scheduleParallaxBatch);
  if (sharedObserver) {
    sharedObserver.disconnect();
    sharedObserver = null;
  }
  if (sharedRafId !== null) {
    cancelAnimationFrame(sharedRafId);
    sharedRafId = null;
  }
}

export default function ParallaxCard({
  children,
  index = 0,
  className = '',
  contentClassName = '',
  style = {},
  onClick,
  maxTilt = 10,
  ...props
}) {
  const cardRef = useRef(null);
  const spotlightRef = useRef(null);
  const entryRef = useRef(null);

  useEffect(() => {
    const node = cardRef.current;
    if (!node) return undefined;

    if (isReducedMotionPreferred()) {
      return undefined;
    }

    ensureSharedListeners();

    const entry = {
      node,
      index,
      isHovered: false,
      isNearViewport: !sharedObserver,
      hasCustomResetTransition: false,
    };
    entryRef.current = entry;
    cardRegistry.set(node, entry);

    if (sharedObserver) {
      sharedObserver.observe(node);
    }

    // Initial position check
    const rect = node.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (rect.bottom >= -250 && rect.top <= vh + 250) {
      entry.isNearViewport = true;
      applyCardParallaxFromRect(
        entry,
        rect,
        vh,
        window.innerWidth || document.documentElement.clientWidth
      );
    }

    return () => {
      if (sharedObserver) {
        sharedObserver.unobserve(node);
      }
      cardRegistry.delete(node);
      entryRef.current = null;
      cleanupSharedListenersIfEmpty();
    };
  }, [index]);

  const applyHover = (e) => {
    const node = cardRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const pctX = Math.max(0, Math.min(100, (x / rect.width) * 100));
    const pctY = Math.max(0, Math.min(100, (y / rect.height) * 100));

    const normX = x / rect.width - 0.5;
    const normY = y / rect.height - 0.5;

    const isTouch =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    const effectiveTilt = isTouch ? 2 : maxTilt;

    const rotateX = -(normY * effectiveTilt);
    const rotateY = normX * effectiveTilt;

    node.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0px, -6px, 0px) scale(1.03)`;
    node.style.opacity = '1';
    node.style.boxShadow =
      '0 22px 32px -10px rgba(225, 29, 72, 0.20), 0 10px 18px -6px rgba(0, 0, 0, 0.08)';
    node.style.transition = 'transform 0.12s ease-out, box-shadow 0.3s ease, opacity 0.3s ease';
    node.style.zIndex = '30';
    node.style.willChange = 'transform';

    if (spotlightRef.current) {
      spotlightRef.current.style.opacity = '1';
      spotlightRef.current.style.background = `radial-gradient(420px circle at ${pctX.toFixed(1)}% ${pctY.toFixed(1)}%, rgba(225, 29, 72, 0.22), rgba(255, 255, 255, 0) 68%)`;
    }
  };

  const handleMouseEnter = (e) => {
    if (entryRef.current) {
      entryRef.current.isHovered = true;
    }
    applyHover(e);
  };

  const handleMouseMove = (e) => {
    applyHover(e);
  };

  const handleMouseLeave = () => {
    const node = cardRef.current;
    if (entryRef.current) {
      entryRef.current.isHovered = false;
      entryRef.current.hasCustomResetTransition = true;
    }
    if (spotlightRef.current) {
      spotlightRef.current.style.opacity = '0';
    }
    if (!node) return;

    node.style.boxShadow = '';
    node.style.zIndex = '';
    node.style.willChange = 'auto';
    node.style.transition =
      'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.35s ease-out, box-shadow 0.35s ease';

    if (entryRef.current && !isReducedMotionPreferred()) {
      const rect = node.getBoundingClientRect();
      applyCardParallaxFromRect(
        entryRef.current,
        rect,
        window.innerHeight || document.documentElement.clientHeight,
        window.innerWidth || document.documentElement.clientWidth
      );
    } else {
      node.style.transform = '';
      node.style.opacity = '';
    }
  };

  const classTokens = className.split(/\s+/).filter(Boolean);
  const outerClassTokens = classTokens.filter((token) => !CONTENT_LAYOUT_CLASS_RE.test(token));
  const innerLayoutTokens = classTokens.filter((token) => CONTENT_LAYOUT_CLASS_RE.test(token));
  const hasFlexKeyword = innerLayoutTokens.some((token) => /(?:^|:)(?:flex|inline-flex)$/.test(token));
  const needsFlexContainer = innerLayoutTokens.some((token) =>
    /(?:^|:)(?:flex-col|flex-row|items-|justify-|gap(?:-[xy])?-)/.test(token)
  );
  const needsFullHeight = needsFlexContainer || classTokens.some((token) => /(?:^|:)h-full$/.test(token));
  const resolvedInnerLayout =
    contentClassName ||
    [
      ...(needsFlexContainer && !hasFlexKeyword ? ['flex flex-col'] : []),
      ...innerLayoutTokens,
    ].join(' ');

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={style}
      className={`group relative overflow-hidden flex flex-col ${outerClassTokens.join(' ')}`}
      {...props}
    >
      {/* Dynamic Cursor Spotlight Radial Overlay */}
      <div
        ref={spotlightRef}
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-10"
        style={{ opacity: 0 }}
      />

      {/* Card Content Layer */}
      <div className={`relative z-20 w-full ${needsFullHeight ? 'flex-1 ' : ''}${resolvedInnerLayout}`}>
        {children}
      </div>
    </div>
  );
}
