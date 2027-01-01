import React, { useState } from 'react';
import SocialPostCard from './SocialPostCard';
import LinkedInPostSkeleton from './LinkedInPostSkeleton';

const POSTS_PER_PAGE = 3;
const MAX_POSTS = 6;

export default function SocialFeedSection({
  id,
  eyebrow,
  heading,
  description,
  posts,
  loading,
  error,
  platform = 'linkedin',
  followLabel,
  followUrl,
  followIcon,
}) {
  const [currentPage, setCurrentPage] = useState(0);

  const visiblePosts = posts.slice(0, MAX_POSTS);
  const totalPages = Math.max(1, Math.ceil(visiblePosts.length / POSTS_PER_PAGE));
  const safePage = currentPage % totalPages;

  const handleNextPage = () => {
    setCurrentPage((prev) => (prev + 1) % totalPages);
  };

  const handlePrevPage = () => {
    setCurrentPage((prev) => (prev - 1 + totalPages) % totalPages);
  };

  return (
    <section id={id} className="w-full bg-surface py-16 lg:py-24 border-b border-hairline-light select-none overflow-hidden">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="reveal-eyebrow font-label-caps uppercase tracking-widest text-primary font-semibold text-[11px] flex items-center gap-2.5">
              <span className="reveal-eyebrow-line bg-primary w-6 h-[2px] rounded-full" />
              <span>{eyebrow}</span>
            </div>
            <h2 className="reveal-heading font-headline-xl text-3xl sm:text-4xl lg:text-5xl text-on-surface font-extrabold tracking-tight">
              {heading}
            </h2>
            <p className="reveal-desc font-body-lg text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {description}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <a
              href={followUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="reveal-on-scroll inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-container hover:bg-primary hover:text-white text-primary transition-all duration-300 font-label-caps text-xs uppercase tracking-wider font-semibold shadow-2xs group border border-hairline-light active:scale-95"
            >
              {followIcon}
              <span>{followLabel}</span>
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </a>
          </div>
        </div>

        {/* Dynamic Content Body */}
        {loading ? (
          <LinkedInPostSkeleton count={3} />
        ) : error ? (
          <div className="p-8 sm:p-12 rounded-2xl bg-surface-card border border-hairline-light text-center max-w-xl mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-primary mx-auto">
              <span className="material-symbols-outlined text-[24px]">wifi_off</span>
            </div>
            <h3 className="font-headline-sm text-lg font-bold text-on-surface">
              Unable to load the latest updates right now.
            </h3>
            <p className="font-body-md text-xs sm:text-sm text-on-surface-variant">
              Please check back later or visit our official page directly.
            </p>
            <a
              href={followUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
            >
              {followLabel} →
            </a>
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="p-8 sm:p-12 rounded-2xl bg-surface-card border border-hairline-light text-center max-w-xl mx-auto space-y-3">
            <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant mx-auto">
              <span className="material-symbols-outlined text-[24px]">feed</span>
            </div>
            <h3 className="font-headline-sm text-lg font-bold text-on-surface">No recent updates yet.</h3>
            <p className="font-body-md text-xs sm:text-sm text-on-surface-variant">
              Check back soon for new announcements and highlights from PIERC.
            </p>
          </div>
        ) : (
          <div className="relative">
            {totalPages > 1 && safePage > 0 && (
              <button
                type="button"
                onClick={handlePrevPage}
                aria-label="Previous 3 posts"
                className="absolute left-2 sm:-left-4 lg:-left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-surface-card/95 backdrop-blur-md border border-hairline-light shadow-lg hover:bg-primary hover:text-white hover:border-primary text-on-surface flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95"
              >
                <span className="material-symbols-outlined text-[22px]">chevron_left</span>
              </button>
            )}

            <div className="overflow-hidden py-4 -my-4 -mx-2">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${safePage * 100}%)` }}
              >
                {Array.from({ length: totalPages }).map((_, pageIdx) => (
                  <div
                    key={pageIdx}
                    className="w-full shrink-0 px-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch"
                  >
                    {visiblePosts
                      .slice(pageIdx * POSTS_PER_PAGE, pageIdx * POSTS_PER_PAGE + POSTS_PER_PAGE)
                      .map((post, idx) => (
                        <SocialPostCard
                          key={post.id || `${pageIdx}-${idx}`}
                          post={post}
                          index={idx}
                          platform={platform}
                        />
                      ))}
                  </div>
                ))}
              </div>
            </div>

            {totalPages > 1 && (
              <button
                type="button"
                onClick={handleNextPage}
                aria-label={safePage === 0 ? 'Next 3 posts' : 'Back to first 3 posts'}
                className="absolute right-2 sm:-right-4 lg:-right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-surface-card/95 backdrop-blur-md border border-hairline-light shadow-lg hover:bg-primary hover:text-white hover:border-primary text-on-surface flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95"
              >
                <span className="material-symbols-outlined text-[22px]">chevron_right</span>
              </button>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-7">
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentPage(idx)}
                    aria-label={`Show posts ${idx * POSTS_PER_PAGE + 1} to ${Math.min((idx + 1) * POSTS_PER_PAGE, visiblePosts.length)}`}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      safePage === idx ? 'w-7 bg-primary' : 'w-2 bg-hairline-light hover:bg-primary/50'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
