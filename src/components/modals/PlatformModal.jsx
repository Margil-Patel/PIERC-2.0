import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';

const EXPAND_DURATION_MS = 640;
const CLOSE_DURATION_MS = 480;
const BACKDROP_DURATION_MS = 400;
const EASE_OUT_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

function getPrefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function getSourceCardEl(cardId) {
  if (!cardId || typeof document === 'undefined') return null;
  const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(cardId) : cardId;
  return document.querySelector(`[data-flagship-card="${escaped}"]`);
}

function getStaggerStyle(visible, phase, delayMs) {
  if (getPrefersReducedMotion()) {
    return { opacity: visible ? 1 : 0, transform: 'none' };
  }
  const isClosing = phase === 'closing';
  return {
    opacity: visible ? 1 : 0,
    transform: visible ? 'translate3d(0px, 0px, 0px)' : 'translate3d(0px, 12px, 0px)',
    transition: isClosing
      ? `opacity 180ms ${EASE_OUT_EXPO} 0ms, transform 180ms ${EASE_OUT_EXPO} 0ms`
      : `opacity 320ms ${EASE_OUT_EXPO} ${delayMs}ms, transform 320ms ${EASE_OUT_EXPO} ${delayMs}ms`,
  };
}

function PlatformModalContent({ platform, origin, onClose, onRegister }) {
  const skipAnimation = getPrefersReducedMotion() || !origin?.rect;

  const [phase, setPhase] = useState(skipAnimation ? 'open' : 'measuring');
  const [backdropVisible, setBackdropVisible] = useState(skipAnimation);
  const [contentVisible, setContentVisible] = useState(skipAnimation);
  const [previewVisible, setPreviewVisible] = useState(!skipAnimation);

  const modalRef = useRef(null);
  const innerRef = useRef(null);
  const closeButtonRef = useRef(null);
  const timersRef = useRef([]);
  const rafsRef = useRef([]);
  const isClosingRef = useRef(false);

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
    rafsRef.current.forEach((id) => cancelAnimationFrame(id));
    rafsRef.current = [];
  }, []);

  const restoreSourceCard = useCallback(() => {
    const sourceEl = getSourceCardEl(origin?.id);
    if (sourceEl) {
      sourceEl.style.visibility = '';
    }
  }, [origin?.id]);

  // Body scroll lock, focus restoration, and cleanup
  useEffect(() => {
    const previousFocused = document.activeElement;
    const htmlEl = document.documentElement;
    const prevHtmlOverflow = htmlEl.style.overflow;
    const prevBodyPaddingRight = document.body.style.paddingRight;

    const scrollbarWidth = window.innerWidth - htmlEl.clientWidth;
    htmlEl.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      htmlEl.style.overflow = prevHtmlOverflow;
      document.body.style.paddingRight = prevBodyPaddingRight;
      restoreSourceCard();
      if (previousFocused && typeof previousFocused.focus === 'function') {
        try {
          previousFocused.focus({ preventScroll: true });
        } catch {
          // Ignore focus errors if element was detached
        }
      }
    };
  }, [restoreSourceCard]);

  // Focus close button once modal opens
  useEffect(() => {
    if (phase === 'open' && closeButtonRef.current) {
      closeButtonRef.current.focus({ preventScroll: true });
    }
  }, [phase]);

  // FLIP Opening Animation
  useLayoutEffect(() => {
    const modalEl = modalRef.current;
    const innerEl = innerRef.current;
    if (!modalEl || skipAnimation) return undefined;

    const targetRect = modalEl.getBoundingClientRect();
    const targetRadius = window.getComputedStyle(modalEl).borderRadius || '24px';
    const sourceRect = origin.rect;
    const sourceRadius = origin.borderRadius || '24px';

    const sourceEl = getSourceCardEl(origin.id);
    if (sourceEl) {
      sourceEl.style.visibility = 'hidden';
    }

    // Place shell synchronously at exact clicked card coordinates before first paint
    modalEl.style.opacity = '1';
    modalEl.style.position = 'fixed';
    modalEl.style.left = `${sourceRect.left}px`;
    modalEl.style.top = `${sourceRect.top}px`;
    modalEl.style.width = `${sourceRect.width}px`;
    modalEl.style.height = `${sourceRect.height}px`;
    modalEl.style.borderRadius = sourceRadius;
    modalEl.style.margin = '0';
    modalEl.style.maxWidth = 'none';
    modalEl.style.maxHeight = 'none';
    modalEl.style.borderColor = 'rgba(225, 29, 72, 0.35)';
    modalEl.style.boxShadow =
      '0 22px 32px -10px rgba(225, 29, 72, 0.20), 0 10px 18px -6px rgba(0, 0, 0, 0.08)';
    modalEl.style.transition = 'none';
    modalEl.style.willChange = 'left, top, width, height, border-radius, box-shadow, border-color';

    if (innerEl) {
      innerEl.style.width = `${targetRect.width}px`;
      innerEl.style.minHeight = `${targetRect.height}px`;
    }

    void modalEl.getBoundingClientRect();

    const raf1 = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => {
        if (isClosingRef.current || !modalRef.current) return;

        setPhase('expanding');
        setBackdropVisible(true);
        setContentVisible(true);
        setPreviewVisible(false);

        modalEl.style.transition = [
          `left ${EXPAND_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `top ${EXPAND_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `width ${EXPAND_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `height ${EXPAND_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `border-radius ${EXPAND_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `box-shadow ${EXPAND_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `border-color ${EXPAND_DURATION_MS}ms ${EASE_OUT_EXPO}`,
        ].join(', ');
        modalEl.style.left = `${targetRect.left}px`;
        modalEl.style.top = `${targetRect.top}px`;
        modalEl.style.width = `${targetRect.width}px`;
        modalEl.style.height = `${targetRect.height}px`;
        modalEl.style.borderRadius = targetRadius;
        modalEl.style.borderColor = '';
        modalEl.style.boxShadow = '';

        const openTimer = setTimeout(() => {
          if (isClosingRef.current || !modalRef.current) return;
          modalEl.style.position = '';
          modalEl.style.left = '';
          modalEl.style.top = '';
          modalEl.style.width = '';
          modalEl.style.height = '';
          modalEl.style.borderRadius = '';
          modalEl.style.margin = '';
          modalEl.style.maxWidth = '';
          modalEl.style.maxHeight = '';
          modalEl.style.transition = '';
          modalEl.style.willChange = '';
          modalEl.style.opacity = '';
          if (innerRef.current) {
            innerRef.current.style.width = '';
            innerRef.current.style.minHeight = '';
          }
          setPhase('open');
        }, EXPAND_DURATION_MS);

        timersRef.current.push(openTimer);
      });
      rafsRef.current.push(raf2);
    });
    rafsRef.current.push(raf1);

    return () => {
      clearScheduled();
      restoreSourceCard();
      if (modalEl) {
        modalEl.style.position = '';
        modalEl.style.left = '';
        modalEl.style.top = '';
        modalEl.style.width = '';
        modalEl.style.height = '';
        modalEl.style.borderRadius = '';
        modalEl.style.margin = '';
        modalEl.style.maxWidth = '';
        modalEl.style.maxHeight = '';
        modalEl.style.transition = '';
        modalEl.style.willChange = '';
        modalEl.style.opacity = '';
        modalEl.style.borderColor = '';
        modalEl.style.boxShadow = '';
      }
      if (innerEl) {
        innerEl.style.width = '';
        innerEl.style.minHeight = '';
      }
    };
  }, [clearScheduled, origin, restoreSourceCard, skipAnimation]);

  const triggerClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    clearScheduled();

    const modalEl = modalRef.current;
    const innerEl = innerRef.current;

    if (getPrefersReducedMotion() || !origin?.rect || !modalEl) {
      restoreSourceCard();
      onClose();
      return;
    }

    const currentRect = modalEl.getBoundingClientRect();
    const currentRadius = window.getComputedStyle(modalEl).borderRadius || '24px';

    let destRect = origin.rect;
    let destRadius = origin.borderRadius || '24px';
    const sourceEl = getSourceCardEl(origin.id);
    if (sourceEl) {
      const freshRect = sourceEl.getBoundingClientRect();
      if (freshRect.width > 0 && freshRect.height > 0) {
        destRect = {
          left: freshRect.left,
          top: freshRect.top,
          width: freshRect.width,
          height: freshRect.height,
        };
        destRadius = window.getComputedStyle(sourceEl).borderRadius || destRadius;
      }
    }

    // Lock current modal geometry (supports interrupting mid-expansion too)
    modalEl.style.transition = 'none';
    modalEl.style.position = 'fixed';
    modalEl.style.left = `${currentRect.left}px`;
    modalEl.style.top = `${currentRect.top}px`;
    modalEl.style.width = `${currentRect.width}px`;
    modalEl.style.height = `${currentRect.height}px`;
    modalEl.style.borderRadius = currentRadius;
    modalEl.style.margin = '0';
    modalEl.style.maxWidth = 'none';
    modalEl.style.maxHeight = 'none';
    modalEl.style.opacity = '1';
    modalEl.style.willChange = 'left, top, width, height, border-radius, box-shadow, border-color';

    if (innerEl) {
      innerEl.style.width = `${currentRect.width}px`;
      innerEl.style.minHeight = `${currentRect.height}px`;
    }

    void modalEl.getBoundingClientRect();

    setPhase('closing');
    setBackdropVisible(false);
    setContentVisible(false);
    setPreviewVisible(false);

    const raf1 = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => {
        if (!modalRef.current) return;

        modalEl.style.transition = [
          `left ${CLOSE_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `top ${CLOSE_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `width ${CLOSE_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `height ${CLOSE_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `border-radius ${CLOSE_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `box-shadow ${CLOSE_DURATION_MS}ms ${EASE_OUT_EXPO}`,
          `border-color ${CLOSE_DURATION_MS}ms ${EASE_OUT_EXPO}`,
        ].join(', ');
        modalEl.style.left = `${destRect.left}px`;
        modalEl.style.top = `${destRect.top}px`;
        modalEl.style.width = `${destRect.width}px`;
        modalEl.style.height = `${destRect.height}px`;
        modalEl.style.borderRadius = destRadius;
        modalEl.style.borderColor = 'rgba(225, 29, 72, 0.35)';
        modalEl.style.boxShadow = '0 10px 25px -5px rgba(225, 29, 72, 0.12)';

        setPreviewVisible(true);

        const closeTimer = setTimeout(() => {
          restoreSourceCard();
          onClose();
        }, CLOSE_DURATION_MS);
        timersRef.current.push(closeTimer);
      });
      rafsRef.current.push(raf2);
    });
    rafsRef.current.push(raf1);
  }, [clearScheduled, onClose, origin, restoreSourceCard]);

  // Escape key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [triggerClose]);

  const isAnimatingBox = phase === 'expanding' || phase === 'closing';
  const reducedMotion = getPrefersReducedMotion();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="platform-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          triggerClose();
        }
      }}
    >
      {/* Translucent Backdrop */}
      <div
        aria-hidden="true"
        onClick={triggerClose}
        className="fixed inset-0 z-0 bg-graphite-deep/80 backdrop-blur-md"
        style={{
          opacity: backdropVisible ? 1 : 0,
          transition: reducedMotion
            ? 'none'
            : `opacity ${BACKDROP_DURATION_MS}ms ${EASE_OUT_EXPO}`,
        }}
      />

      {/* Expanding / Modal Card Shell */}
      <div
        ref={modalRef}
        className={`relative z-10 w-full max-w-2xl bg-surface-card border border-hairline-light rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col ${
          isAnimatingBox ? 'items-center' : ''
        }`}
        style={phase === 'measuring' ? { opacity: 0 } : undefined}
      >
        {/* Cross-fade Card Preview Overlay (seamless transition from/to clicked card) */}
        {phase !== 'open' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 bg-surface-card p-5 sm:p-6 flex flex-col justify-between overflow-hidden"
            style={{
              opacity: previewVisible ? 1 : 0,
              transition: reducedMotion
                ? 'none'
                : phase === 'closing'
                  ? `opacity 220ms ${EASE_OUT_EXPO} 150ms`
                  : `opacity 180ms ${EASE_OUT_EXPO} 0ms`,
            }}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-primary font-label-caps text-[10px] font-semibold uppercase tracking-wider">
                  {platform.category}
                </span>
                <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-primary shadow-xs">
                  <span className="material-symbols-outlined text-[20px]">{platform.icon}</span>
                </div>
              </div>

              <div>
                <h3 className="font-headline-md text-lg sm:text-xl font-bold text-on-surface">
                  {platform.title}
                </h3>
                <p className="font-label-code text-xs text-primary font-semibold mt-0.5">
                  {platform.tagline}
                </p>
              </div>

              <p className="font-body-md text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                {platform.description}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {platform.highlights.map((h, hIdx) => (
                  <span
                    key={hIdx}
                    className="px-2 py-0.5 rounded-md bg-surface-container-low text-[10px] font-medium text-on-surface-variant"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-hairline-light/60">
              <div className="w-full py-2 px-3.5 rounded-xl bg-surface-container text-primary text-xs font-semibold font-label-caps uppercase tracking-wider flex items-center justify-between">
                <span>{(platform.badgeText || '').replace(' →', '').replace(' ->', '')}</span>
                <span className="font-bold text-sm">→</span>
              </div>
            </div>
          </div>
        )}

        {/* Modal Inner Layout Wrapper (fixed to target width while shell animates to prevent text reflow) */}
        <div ref={innerRef} className="w-full flex flex-col flex-1 min-h-0">
          {/* Header */}
          <div
            className="bg-graphite-deep text-canvas-light px-5 sm:px-6 py-5 border-b border-graphite-border relative shrink-0"
            style={
              reducedMotion
                ? undefined
                : {
                    opacity: contentVisible ? 1 : 0,
                    transition:
                      phase === 'closing'
                        ? `opacity 180ms ${EASE_OUT_EXPO} 0ms`
                        : `opacity 300ms ${EASE_OUT_EXPO} 70ms`,
                  }
            }
          >
            <div className="relative z-0" style={getStaggerStyle(contentVisible, phase, 120)}>
              <span className="px-3 py-1 rounded-full bg-primary/30 border border-primary/50 text-electric-glow font-label-caps text-xs uppercase font-semibold">
                {platform.category}
              </span>

              <h3
                id="platform-modal-title"
                className="font-headline-xl text-xl sm:text-3xl font-extrabold text-canvas-light mt-3 pr-12"
              >
                {platform.title}
              </h3>
              <p className="font-label-code text-xs text-electric-glow mt-1 font-semibold">
                {platform.tagline}
              </p>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerClose();
              }}
              className="absolute top-5 right-5 z-20 w-10 h-10 rounded-full bg-graphite-surface hover:bg-graphite-border text-canvas-light flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              aria-label="Close Modal"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Content */}
          <div className="p-5 sm:p-8 space-y-6 overflow-y-auto flex-1">
            <div style={getStaggerStyle(contentVisible, phase, 185)}>
              <h4 className="font-label-caps text-xs uppercase tracking-wider text-outline font-bold mb-2">
                Platform Overview &amp; Mandate
              </h4>
              <p className="font-body-md text-sm text-on-surface-variant leading-relaxed">
                {platform.description}
              </p>
            </div>

            <div style={getStaggerStyle(contentVisible, phase, 250)}>
              <h4 className="font-label-caps text-xs uppercase tracking-wider text-outline font-bold mb-3">
                Key Metrics &amp; Deliverables
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {platform.highlights.map((h, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-surface-container-low border border-hairline-light"
                  >
                    <span className="font-label-code text-xs text-primary font-bold block">
                      0{idx + 1}
                    </span>
                    <p className="font-body-sm text-xs text-on-surface font-semibold mt-1">{h}</p>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="p-4 rounded-2xl bg-surface-container border border-hairline-light space-y-1"
              style={getStaggerStyle(contentVisible, phase, 315)}
            >
              <span className="font-label-caps text-[11px] text-primary font-bold uppercase tracking-wider">
                Host Campus &amp; Infrastructure
              </span>
              <p className="text-xs text-on-surface-variant">
                Central Auditorium &amp; Incubation Labs, Parul University, Vadodara, Gujarat.
              </p>
            </div>

            <div
              className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3"
              style={getStaggerStyle(contentVisible, phase, 380)}
            >
              <button
                type="button"
                onClick={triggerClose}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-surface-container text-on-surface font-medium text-sm hover:bg-surface-container-high transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  clearScheduled();
                  restoreSourceCard();
                  onClose();
                  if (onRegister) onRegister(platform.title);
                }}
                className="w-full sm:w-auto px-8 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-sm hover:bg-primary-container transition-all shadow-md cursor-pointer"
              >
                Register for {platform.title} →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PlatformModal({ platform, origin, isOpen, onClose, onRegister }) {
  if (!isOpen || !platform || typeof document === 'undefined') return null;

  return createPortal(
    <PlatformModalContent
      key={platform.id || platform.title}
      platform={platform}
      origin={origin}
      onClose={onClose}
      onRegister={onRegister}
    />,
    document.body
  );
}
