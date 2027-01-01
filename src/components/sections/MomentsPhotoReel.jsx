import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import './MomentsPhotoReel.css';

const MOMENTS_PHOTOS = [
  {
    id: 'photo-1',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FIMG_4936.PNG?alt=media&token=77e2f3f3-f147-406a-8a60-a75b35466936',
    title: 'Ecosystem Innovation Summit',
    tag: 'ECOSYSTEM',
    desc: 'Student innovators & collegiate founders pitching at PIERC central auditorium.',
  },
  {
    id: 'photo-2',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FDSC01317.jpg?alt=media&token=ef0107ce-8aa9-407a-8d3d-46059c9ec29b',
    title: 'Makerspace & FabLab Hands-On',
    tag: 'PROTOTYPING',
    desc: 'Hardware founders testing rapid electronic and mechanical prototypes.',
  },
  {
    id: 'photo-3',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FIMG_7713.JPEG?alt=media&token=470ac0ba-a98f-49da-a73b-e560586f801e',
    title: 'Vadodara Hackathon Intensive',
    tag: 'HACKATHON',
    desc: '48-hour continuous coding & embedded hardware validation sprint.',
  },
  {
    id: 'photo-4',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FDSC01459.jpg?alt=media&token=5e8b1ca4-6e44-4751-9c84-ff51314b5815',
    title: 'Founders Strategy Session',
    tag: 'IDEATION',
    desc: 'Collaborative strategy mapping and unit economics acceleration.',
  },
  {
    id: 'photo-5',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FIMG_7718.JPEG?alt=media&token=5be564e6-6936-4984-aac2-3d3e17c505cc',
    title: 'Mentor Roundtables',
    tag: 'MENTORSHIP',
    desc: '1-on-1 strategic feedback from angel syndicates and venture directors.',
  },
  {
    id: 'photo-6',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FIMG_7720.JPEG?alt=media&token=8e82c5e2-36d2-4c7b-99d1-96b0e5d1990a',
    title: 'Startup Nivesh Pitch Day',
    tag: 'INVESTMENT',
    desc: 'Connecting seed-stage collegiate startups with early-stage investors.',
  },
  {
    id: 'photo-7',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FIMG_7734.JPEG?alt=media&token=7ee982c2-7e0a-4810-b1de-e5be6cc3d402',
    title: 'Women Startup Meet Keynotes',
    tag: 'COMMUNITY',
    desc: 'Inspiring female innovators, institutional leaders, and venture catalysts.',
  },
  {
    id: 'photo-8',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FDSC08687.jpg?alt=media&token=4c4dd052-cec3-44dc-8d19-8429cc613c96',
    title: 'Campus Co-Working Collaboration',
    tag: 'INCUBATION',
    desc: '24/7 dedicated workspaces for resident student startups and research teams.',
  },
  {
    id: 'photo-9',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FDSC02677.jpg?alt=media&token=6afe45a0-db09-4e99-967f-b0f7a169dcab',
    title: 'Annual Ecosystem Showcase',
    tag: 'SHOWCASE',
    desc: 'Showcasing deep-tech, healthcare, and IoT innovations to the ecosystem.',
  },
  {
    id: 'photo-10',
    src: 'https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/home_gallery%2FDSC01535.jpg?alt=media&token=aabf4d19-643c-4eb9-a57b-d6a0974e5902',
    title: 'Demo Day Graduation & Awards',
    tag: 'CELEBRATION',
    desc: 'Celebrating milestone achievements, venture grants, and commercial launches.',
  },
];

export default function MomentsPhotoReel() {
  const [isVisible, setIsVisible] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [swapTick, setSwapTick] = useState(0);

  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const imgWrapperRef = useRef(null);
  const animationFrameRef = useRef(null);
  const positionRef = useRef(0);
  const lastTimeRef = useRef(null);
  const isInViewportRef = useRef(false);
  const isHoveredRef = useRef(false);
  const isLightboxOpenRef = useRef(false);
  const isClosingLightboxRef = useRef(false);
  const originRectRef = useRef(null);
  const originCardIdxRef = useRef(null);
  const shouldFlipOnMountRef = useRef(false);
  const closeTimerRef = useRef(null);
  const openRafRef = useRef({ outer: null, inner: null });
  const touchSwipeRef = useRef({ active: false, startX: 0, startY: 0, lastX: 0, didDrag: false });
  
  // Scroll velocity boosting state
  const lastScrollYRef = useRef(0);
  const scrollBoostRef = useRef(0);

  // Touch swipe support for Lightbox
  const touchStartXRef = useRef(null);

  // Check reduced motion preference
  const isReducedMotion = useRef(
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  );

  const wrapPosition = useCallback((pos, trackWidth) => {
    if (trackWidth <= 0) return pos;
    let next = pos;
    while (next <= -trackWidth) {
      next += trackWidth;
    }
    while (next > 0) {
      next -= trackWidth;
    }
    return next;
  }, []);

  // 1. Intersection Observer & Continuous Infinite Animation Loop (pauses completely when off-screen)
  useEffect(() => {
    const startLoop = () => {
      if (isReducedMotion.current || animationFrameRef.current !== null || !isInViewportRef.current) {
        return;
      }
      lastTimeRef.current = null;
      const animate = (timestamp) => {
        if (!isInViewportRef.current) {
          animationFrameRef.current = null;
          return;
        }
        if (!lastTimeRef.current) lastTimeRef.current = timestamp;
        const deltaTime = Math.min(0.05, (timestamp - lastTimeRef.current) / 1000);
        lastTimeRef.current = timestamp;

        if (trackRef.current) {
          const trackWidth = trackRef.current.scrollWidth / 2;

          if (trackWidth > 0) {
            const baseSpeed = 32;
            scrollBoostRef.current *= 0.92;
            const currentSpeed =
              isHoveredRef.current || isLightboxOpenRef.current
                ? 0
                : baseSpeed * (1 + scrollBoostRef.current);

            positionRef.current = wrapPosition(
              positionRef.current - currentSpeed * deltaTime,
              trackWidth
            );

            trackRef.current.style.transform = `translate3d(${positionRef.current}px, 0, 0)`;
          }
        }

        animationFrameRef.current = requestAnimationFrame(animate);
      };

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInViewportRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          setIsVisible(true);
          startLoop();
        } else {
          stopLoop();
        }
      },
      { rootMargin: '150px 0px', threshold: 0.05 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    if (isInViewportRef.current) {
      startLoop();
    }

    return () => {
      observer.disconnect();
      stopLoop();
    };
  }, [wrapPosition]);

  // 2. Two-finger trackpad / horizontal wheel scrolling on the gallery viewport
  useEffect(() => {
    const viewportEl = viewportRef.current;
    if (!viewportEl) return undefined;

    const handleWheel = (e) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      const isHorizontalScroll = absX > absY || (e.shiftKey && absY > 0);
      if (!isHorizontalScroll) return;

      e.preventDefault();
      if (!trackRef.current) return;

      const trackWidth = trackRef.current.scrollWidth / 2;
      if (trackWidth <= 0) return;

      const rawDelta = absX >= absY ? e.deltaX : e.deltaY;
      const pixelDelta = e.deltaMode === 1 ? rawDelta * 16 : rawDelta;

      positionRef.current = wrapPosition(positionRef.current - pixelDelta, trackWidth);
      trackRef.current.style.transform = `translate3d(${positionRef.current}px, 0, 0)`;
    };

    viewportEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewportEl.removeEventListener('wheel', handleWheel);
    };
  }, [wrapPosition]);

  // 2. Scroll Velocity Coupling (only active while reel is in viewport)
  useEffect(() => {
    let scrollTimeout;
    const handleScroll = () => {
      if (!isInViewportRef.current) return;
      const currentY = window.scrollY;
      const deltaY = Math.abs(currentY - lastScrollYRef.current);
      lastScrollYRef.current = currentY;

      scrollBoostRef.current = Math.min(1.8, scrollBoostRef.current + deltaY * 0.015);

      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        scrollBoostRef.current = 0;
      }, 200);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, []);

  // Lightbox handlers
  const openLightbox = (index, rawIdx = null, sourceEl = null) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openRafRef.current.outer) cancelAnimationFrame(openRafRef.current.outer);
    if (openRafRef.current.inner) cancelAnimationFrame(openRafRef.current.inner);

    const rect = sourceEl?.getBoundingClientRect?.();
    originRectRef.current = rect
      ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
      : null;
    originCardIdxRef.current = rawIdx;
    shouldFlipOnMountRef.current = true;
    isClosingLightboxRef.current = false;
    isLightboxOpenRef.current = true;

    setSwapTick(0);
    setLightboxOpen(Boolean(isReducedMotion.current));
    setLightboxIndex(index % MOMENTS_PHOTOS.length);
  };

  const closeLightbox = useCallback(() => {
    if (isClosingLightboxRef.current || lightboxIndex === null) return;

    if (openRafRef.current.outer) cancelAnimationFrame(openRafRef.current.outer);
    if (openRafRef.current.inner) cancelAnimationFrame(openRafRef.current.inner);

    if (isReducedMotion.current) {
      isLightboxOpenRef.current = false;
      isClosingLightboxRef.current = false;
      setLightboxOpen(false);
      setLightboxIndex(null);
      return;
    }

    isClosingLightboxRef.current = true;
    setLightboxOpen(false);

    const wrapperEl = imgWrapperRef.current;
    if (wrapperEl) {
      const targetRect = wrapperEl.getBoundingClientRect();
      let destRect = null;

      // Prefer live rect of clicked card (if still in reel & visible), or matching photo card
      const preferredCard =
        originCardIdxRef.current !== null
          ? sectionRef.current?.querySelector(`[data-reel-card-idx="${originCardIdxRef.current}"]`)
          : null;
      const candidateEls = [
        preferredCard,
        ...(sectionRef.current?.querySelectorAll(`[data-photo-idx="${lightboxIndex}"]`) || []),
      ].filter(Boolean);

      for (const el of candidateEls) {
        const r = el.getBoundingClientRect();
        if (r.right > 20 && r.left < window.innerWidth - 20 && r.width > 20 && r.height > 20) {
          destRect = r;
          break;
        }
      }

      if (destRect && targetRect.width > 40 && targetRect.height > 40) {
        const dx = destRect.left + destRect.width / 2 - (targetRect.left + targetRect.width / 2);
        const dy = destRect.top + destRect.height / 2 - (targetRect.top + targetRect.height / 2);
        const sx = Math.max(0.15, destRect.width / targetRect.width);
        const sy = Math.max(0.15, destRect.height / targetRect.height);

        wrapperEl.style.transition =
          'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease-out 60ms';
        wrapperEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
        wrapperEl.style.opacity = '0';
      } else {
        wrapperEl.style.transition =
          'transform 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease-out';
        wrapperEl.style.transform = 'translate3d(0, 14px, 0) scale(0.91)';
        wrapperEl.style.opacity = '0';
      }
    }

    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      isClosingLightboxRef.current = false;
      isLightboxOpenRef.current = false;
      setLightboxIndex(null);
    }, 350);
  }, [lightboxIndex]);

  const nextLightbox = useCallback(() => {
    if (isClosingLightboxRef.current) return;
    setSwapTick((t) => t + 1);
    setLightboxIndex((prev) => (prev !== null ? (prev + 1) % MOMENTS_PHOTOS.length : null));
  }, []);

  const prevLightbox = useCallback(() => {
    if (isClosingLightboxRef.current) return;
    setSwapTick((t) => t + 1);
    setLightboxIndex((prev) =>
      prev !== null ? (prev - 1 + MOMENTS_PHOTOS.length) % MOMENTS_PHOTOS.length : null
    );
  }, []);

  // FLIP opening animation when lightbox mounts
  useLayoutEffect(() => {
    if (lightboxIndex === null || !shouldFlipOnMountRef.current) return;
    shouldFlipOnMountRef.current = false;

    const wrapperEl = imgWrapperRef.current;
    if (!wrapperEl || isReducedMotion.current) return;

    const origin = originRectRef.current;
    const targetRect = wrapperEl.getBoundingClientRect();

    wrapperEl.style.transition = 'none';
    if (origin && targetRect.width > 40 && targetRect.height > 40) {
      const dx = origin.left + origin.width / 2 - (targetRect.left + targetRect.width / 2);
      const dy = origin.top + origin.height / 2 - (targetRect.top + targetRect.height / 2);
      const sx = Math.max(0.15, origin.width / targetRect.width);
      const sy = Math.max(0.15, origin.height / targetRect.height);

      wrapperEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
      wrapperEl.style.opacity = '0.88';
    } else {
      wrapperEl.style.transform = 'translate3d(0, 18px, 0) scale(0.9)';
      wrapperEl.style.opacity = '0';
    }

    openRafRef.current.outer = requestAnimationFrame(() => {
      openRafRef.current.inner = requestAnimationFrame(() => {
        setLightboxOpen(true);
        if (!imgWrapperRef.current || isClosingLightboxRef.current) return;
        imgWrapperRef.current.style.transition =
          'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease-out';
        imgWrapperRef.current.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
        imgWrapperRef.current.style.opacity = '1';
      });
    });
  }, [lightboxIndex]);

  // Body scroll lock + cleanup while Lightbox is active
  useEffect(() => {
    if (lightboxIndex === null) return;

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [lightboxIndex]);

  // Cleanup any pending animation timers on unmount
  useEffect(() => {
    const openRafs = openRafRef.current;
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (openRafs.outer) cancelAnimationFrame(openRafs.outer);
      if (openRafs.inner) cancelAnimationFrame(openRafs.inner);
    };
  }, []);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') nextLightbox();
      if (e.key === 'ArrowLeft') prevLightbox();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, closeLightbox, nextLightbox, prevLightbox]);

  // Touch swipe handlers for Lightbox
  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diffX = touchStartXRef.current - touchEndX;

    if (Math.abs(diffX) > 40) {
      if (diffX > 0) nextLightbox();
      else prevLightbox();
    }

    touchStartXRef.current = null;
  };

  // Combine sequence A & sequence B for seamless infinite looping
  const doublePhotos = [...MOMENTS_PHOTOS, ...MOMENTS_PHOTOS];

  return (
    <section
      ref={sectionRef}
      className="pierc-photo-reel"
      id="moments-photo-reel-section"
      aria-label="Moments That Move Us"
    >
      <div
        className={`pierc-photo-reel__reveal-wrapper ${
          isVisible ? 'pierc-photo-reel--visible' : ''
        }`}
      >
        {/* Header */}
        <div className="pierc-photo-reel__header">
          <div className="pierc-photo-reel__eyebrow">
            <span>●</span>
            <span>PIERC GALLERY</span>
          </div>
          <h2 className="pierc-photo-reel__title">MOMENTS THAT MOVE US</h2>
          <p className="pierc-photo-reel__subtitle">
            “People. Ideas. Conversations. Memories.”
          </p>
        </div>

        {/* Continuous Horizontal Strip Viewport */}
        <div
          ref={viewportRef}
          className="pierc-photo-reel__viewport"
          onMouseEnter={() => {
            isHoveredRef.current = true;
          }}
          onMouseLeave={() => {
            isHoveredRef.current = false;
          }}
          onTouchStart={(e) => {
            const touch = e.touches[0];
            touchSwipeRef.current = {
              active: true,
              startX: touch.clientX,
              startY: touch.clientY,
              lastX: touch.clientX,
              didDrag: false,
            };
          }}
          onTouchMove={(e) => {
            if (!touchSwipeRef.current.active || !trackRef.current) return;
            const touch = e.touches[0];
            const dx = touch.clientX - touchSwipeRef.current.lastX;
            const totalDx = Math.abs(touch.clientX - touchSwipeRef.current.startX);
            const totalDy = Math.abs(touch.clientY - touchSwipeRef.current.startY);
            if (totalDx > 6 && totalDx > totalDy) {
              touchSwipeRef.current.didDrag = true;
              const trackWidth = trackRef.current.scrollWidth / 2;
              if (trackWidth > 0) {
                positionRef.current = wrapPosition(positionRef.current + dx, trackWidth);
                trackRef.current.style.transform = `translate3d(${positionRef.current}px, 0, 0)`;
              }
            }
            touchSwipeRef.current.lastX = touch.clientX;
          }}
          onTouchEnd={() => {
            touchSwipeRef.current.active = false;
          }}
        >
          {/* Vignette Edge Fades */}
          <div className="pierc-photo-reel__fade-left" aria-hidden="true" />
          <div className="pierc-photo-reel__fade-right" aria-hidden="true" />

          {/* Moving Track */}
          <div ref={trackRef} className="pierc-photo-reel__track-container">
            {doublePhotos.map((photo, idx) => (
              <div
                key={`${photo.id}-${idx}`}
                data-reel-card-idx={idx}
                data-photo-idx={idx % MOMENTS_PHOTOS.length}
                className="pierc-photo-reel__item"
                onClick={(e) => {
                  if (touchSwipeRef.current.didDrag) {
                    touchSwipeRef.current.didDrag = false;
                    return;
                  }
                  openLightbox(idx % MOMENTS_PHOTOS.length, idx, e.currentTarget);
                }}
                role="button"
                tabIndex={0}
                aria-label={`View photo: ${photo.title}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openLightbox(idx % MOMENTS_PHOTOS.length, idx, e.currentTarget);
                  }
                }}
              >
                <img
                  src={photo.src}
                  alt={photo.title}
                  className="pierc-photo-reel__img"
                  loading="lazy"
                />
                <div className="pierc-photo-reel__item-overlay" />
                <div className="pierc-photo-reel__item-caption">
                  <h3 className="pierc-photo-reel__item-title">{photo.title}</h3>
                  <span className="pierc-photo-reel__item-tag">{photo.tag}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lightbox Modal (portaled to body so ancestor 3D transforms never clip fixed positioning) */}
      {lightboxIndex !== null &&
        createPortal(
          <div
            className={`pierc-lightbox ${lightboxOpen ? 'pierc-lightbox--open' : ''}`}
            onClick={closeLightbox}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            role="dialog"
            aria-modal="true"
            aria-label="Photo Lightbox"
          >
            <div
              className="pierc-lightbox__content"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                className="pierc-lightbox__close"
                onClick={closeLightbox}
                title="Close Lightbox"
                aria-label="Close"
              >
                ✕
              </button>

              {/* Prev Button */}
              <button
                className="pierc-lightbox__btn pierc-lightbox__btn--prev"
                onClick={prevLightbox}
                title="Previous Photo"
                aria-label="Previous"
              >
                ←
              </button>

              {/* Main Image */}
              <div ref={imgWrapperRef} className="pierc-lightbox__img-wrapper">
                <img
                  key={`${MOMENTS_PHOTOS[lightboxIndex].id}-${swapTick}`}
                  src={MOMENTS_PHOTOS[lightboxIndex].src}
                  alt={MOMENTS_PHOTOS[lightboxIndex].title}
                  className={`pierc-lightbox__img ${
                    swapTick > 0 ? 'pierc-lightbox__img--swap' : ''
                  }`}
                />
              </div>

              {/* Info Caption */}
              <div className="pierc-lightbox__info">
                <h3 className="pierc-lightbox__title">
                  {MOMENTS_PHOTOS[lightboxIndex].title}
                </h3>
                <p className="pierc-lightbox__desc">
                  {MOMENTS_PHOTOS[lightboxIndex].desc}
                </p>
              </div>

              {/* Next Button */}
              <button
                className="pierc-lightbox__btn pierc-lightbox__btn--next"
                onClick={nextLightbox}
                title="Next Photo"
                aria-label="Next"
              >
                →
              </button>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
