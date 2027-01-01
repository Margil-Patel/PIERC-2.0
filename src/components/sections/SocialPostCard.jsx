import React, { useState, useEffect } from 'react';
import ParallaxCard from '../common/ParallaxCard';

const SLIDE_INTERVAL_MS = 2800;

const PLATFORM_META = {
  linkedin: {
    defaultUrl: 'https://www.linkedin.com/company/pierc-parul-university/',
    defaultAuthor: 'PIERC',
    cta: 'Read on LinkedIn',
    ariaPrefix: 'Open PIERC LinkedIn post',
    fallbackSubtitle: 'Research Centre Official Dispatch',
    badgeLabel: 'LinkedIn',
  },
  instagram: {
    defaultUrl: 'https://www.instagram.com/pierc_pu/',
    defaultAuthor: '@pierc_pu',
    cta: 'View on Instagram',
    ariaPrefix: 'Open PIERC Instagram post',
    fallbackSubtitle: '@pierc_pu Official Update',
    badgeLabel: 'Instagram',
  },
};

function PlatformIcon({ platform }) {
  if (platform === 'instagram') {
    return (
      <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shadow-sm">
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z" />
        </svg>
      </span>
    );
  }

  return (
    <span className="w-7 h-7 rounded-lg bg-surface-card/90 backdrop-blur-md text-[#0A66C2] flex items-center justify-center shadow-sm border border-hairline-light">
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.25V10.9H6.46M7.86 6.66a1.6 1.6 0 0 0-1.6 1.6 1.6 1.6 0 0 0 1.6 1.6 1.6 1.6 0 0 0 1.6-1.6 1.6 1.6 0 0 0-1.6-1.6Z" />
      </svg>
    </span>
  );
}

export default function SocialPostCard({ post, index = 0, platform = 'linkedin' }) {
  const meta = PLATFORM_META[platform] || PLATFORM_META.linkedin;
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const [videoError, setVideoError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const hasVideo = Boolean(post?.videoUrl) && !videoError;
  const list = Array.isArray(post?.imageUrls) ? post.imageUrls : [];
  const mergedImages = post?.imageUrl ? [post.imageUrl, ...list] : list;
  const rawImages = Array.from(new Set(mergedImages.filter(Boolean)));

  const validImages = rawImages.filter((url) => !failedUrls.has(url));
  const hasImages = validImages.length > 0;
  const isCarousel = !hasVideo && validImages.length > 1;
  const activeSlide = validImages.length > 0 ? slideIndex % validImages.length : 0;
  const hasMedia = hasVideo || hasImages;
  const avatarSrc = avatarError ? '/images/pierc-logo.jpg' : (post?.authorAvatar || '/images/pierc-logo.jpg');
  const targetUrl = post?.postUrl || meta.defaultUrl;

  useEffect(() => {
    if (!isCarousel || paused) return undefined;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % validImages.length);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isCarousel, paused, validImages.length]);

  const markImageFailed = (badUrl) => {
    setFailedUrls((prev) => {
      if (prev.has(badUrl)) return prev;
      const next = new Set(prev);
      next.add(badUrl);
      return next;
    });
  };

  return (
    <a
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${meta.ariaPrefix}: ${(post?.text || 'Update').slice(0, 80)}`}
      className="block h-full rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <ParallaxCard
        index={index}
        className="p-5 sm:p-6 rounded-2xl bg-surface-card border border-hairline-light shadow-2xs hover:border-primary/40 transition-all duration-300 flex flex-col justify-between group h-full cursor-pointer select-none overflow-hidden"
      >
        <div className="space-y-4">
          {/* 1. Post Media Container (Video autoplay, Sliding Carousel, or Single Image) */}
          <div
            className="relative w-full h-48 sm:h-52 rounded-xl overflow-hidden bg-surface-container border border-hairline-light/60 shrink-0"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {hasVideo ? (
              <video
                src={post.videoUrl}
                poster={validImages[0] || undefined}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                onError={() => setVideoError(true)}
                className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
              />
            ) : isCarousel ? (
              <div
                className="flex w-full h-full transition-transform duration-700 ease-out"
                style={{ transform: `translateX(-${activeSlide * 100}%)` }}
              >
                {validImages.map((imgSrc, imgIdx) => (
                  <img
                    key={imgSrc}
                    src={imgSrc}
                    alt={`PIERC ${meta.badgeLabel} Update slide ${imgIdx + 1}`}
                    loading={imgIdx <= 1 ? 'eager' : 'lazy'}
                    onError={() => markImageFailed(imgSrc)}
                    className="w-full h-full shrink-0 object-cover"
                  />
                ))}
              </div>
            ) : hasImages ? (
              <img
                src={validImages[0]}
                alt={`PIERC ${meta.badgeLabel} Update`}
                onError={() => markImageFailed(validImages[0])}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-surface-container via-surface-container-high to-surface-container-low p-5 flex flex-col justify-between relative overflow-hidden group-hover:scale-[1.02] transition-transform duration-500">
                <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-primary/10 blur-xl pointer-events-none" />
                <div className="absolute -left-6 -top-6 w-24 h-24 rounded-full bg-secondary/10 blur-xl pointer-events-none" />

                <div className="flex items-center justify-between relative z-10">
                  <span className="font-label-caps text-[10px] uppercase tracking-widest text-primary font-bold px-2.5 py-1 rounded-full bg-surface-card/80 backdrop-blur-sm border border-hairline-light">
                    PIERC Update
                  </span>
                  <PlatformIcon platform={platform} />
                </div>

                <div className="relative z-10 space-y-1">
                  <span className="font-headline-sm text-lg font-extrabold text-on-surface tracking-tight block">
                    Parul Innovation &amp; Entrepreneurship
                  </span>
                  <span className="font-label-code text-xs text-on-surface-variant font-medium block">
                    {meta.fallbackSubtitle}
                  </span>
                </div>
              </div>
            )}

            {/* Carousel Counter Pill & Slide Indicator */}
            {isCarousel && (
              <>
                <div className="absolute top-3 left-3 z-10 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-white font-label-code text-[10px] font-semibold border border-white/15">
                  {activeSlide + 1} / {validImages.length}
                </div>
                <div className="absolute bottom-2.5 inset-x-4 z-10 flex items-center justify-center gap-1 pointer-events-none">
                  {validImages.length <= 10 ? (
                    validImages.map((_, dotIdx) => (
                      <span
                        key={dotIdx}
                        className={`h-1 rounded-full transition-all duration-300 ${
                          dotIdx === activeSlide ? 'w-4 bg-white shadow-xs' : 'w-1.5 bg-white/55'
                        }`}
                      />
                    ))
                  ) : (
                    <div className="w-24 h-1 rounded-full bg-white/30 overflow-hidden">
                      <div
                        className="h-full bg-white rounded-full transition-all duration-500"
                        style={{ width: `${((activeSlide + 1) / validImages.length) * 100}%` }}
                      />
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Overlay Tag for Platform & Video/Reel */}
            {hasMedia && (
              <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
                {hasVideo && (
                  <span className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md text-white font-label-caps text-[9px] font-bold tracking-wider uppercase border border-white/15">
                    {post?.mediaType === 'video-reel' ? 'Reel' : 'Video'}
                  </span>
                )}
                <PlatformIcon platform={platform} />
              </div>
            )}
          </div>

          {/* 2. PIERC Branding & Meta */}
          <div className="flex items-center gap-3 pt-1">
            <div className="w-9 h-9 rounded-full bg-white overflow-hidden flex items-center justify-center border border-hairline-light shrink-0">
              <img
                src={avatarSrc}
                alt="PIERC Logo"
                onError={() => setAvatarError(true)}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-headline-sm text-sm font-bold text-on-surface truncate">
                  {post.authorName || meta.defaultAuthor}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
              </div>
              <span className="font-label-code text-[11px] text-on-surface-variant font-medium block">
                {post.publishedAt}
              </span>
            </div>
          </div>

          {/* 3. Post Content */}
          <p className="font-body-md text-xs sm:text-sm text-on-surface-variant leading-relaxed line-clamp-4 min-h-[4.5rem]">
            {post.text}
          </p>
        </div>

        {/* 4. CTA */}
        <div className="pt-4 border-t border-hairline-light/80 mt-4 flex items-center justify-between">
          <span className="font-label-caps text-[11px] uppercase tracking-wider font-semibold text-primary group-hover:text-primary-container transition-colors flex items-center gap-1.5">
            {meta.cta}
          </span>
          <span className="text-primary font-bold text-base transition-transform duration-300 ease-out group-hover:translate-x-1.5">
            →
          </span>
        </div>
      </ParallaxCard>
    </a>
  );
}
