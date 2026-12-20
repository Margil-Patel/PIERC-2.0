import React, { useState, useMemo } from 'react';
import { useSiteData } from '../../context/SiteDataContext';
import ParallaxCard from '../common/ParallaxCard';

const PAGE_SIZE = 6;

export default function StartupsShowcaseSection() {
  const { siteData } = useSiteData();
  const startups = useMemo(
    () => siteData.incubatedStartups || [],
    [siteData.incubatedStartups]
  );

  const [selectedSector, setSelectedSector] = useState('All');
  const [page, setPage] = useState(0);

  const sectors = useMemo(() => {
    const unique = new Set(startups.map((s) => (s.sector || '').split('/')[0].trim()).filter(Boolean));
    return ['All', ...unique];
  }, [startups]);

  const filtered = useMemo(() => {
    if (selectedSector === 'All') return startups;
    return startups.filter((s) => (s.sector || '').toLowerCase().includes(selectedSector.toLowerCase()));
  }, [startups, selectedSector]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const currentSlice = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <section
      id="incubated-startups"
      className="w-full bg-surface-container-low py-16 lg:py-24 border-b border-hairline-light overflow-hidden"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="reveal-eyebrow font-label-caps uppercase tracking-widest text-primary font-semibold text-[11px] flex items-center gap-2.5">
              <span className="reveal-eyebrow-line bg-primary" />
              <span>Our Startups</span>
            </div>
            <h2 className="reveal-heading font-headline-xl text-2xl sm:text-3xl lg:text-4xl text-on-surface font-extrabold tracking-tight">
              From Vision to Reality
            </h2>
            <p className="reveal-desc font-body-md text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              The companies built inside PIERC—hiring teams, winning grants, filing patents, and raising venture capital across India.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-label-code text-xs text-primary font-bold bg-surface-card border border-hairline-light px-3.5 py-1.5 rounded-full">
              {startups.length} Featured Portfolio Ventures
            </span>
          </div>
        </div>

        {/* Sector Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-6 scrollbar-none">
          {sectors.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => {
                setSelectedSector(sec);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-full font-label-caps text-[11px] uppercase tracking-wider font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedSector === sec
                  ? 'bg-primary text-on-primary shadow-2xs'
                  : 'bg-surface-card border border-hairline-light text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        {/* Startups Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {currentSlice.map((startup, idx) => (
            <ParallaxCard
              key={startup.id || idx}
              index={idx}
              className="p-6 rounded-2xl bg-surface-card border border-hairline-light shadow-2xs hover:border-primary/40 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-primary font-label-caps text-[10px] font-bold uppercase tracking-wider">
                    {startup.sector}
                  </span>
                  {startup.highlight && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-label-code text-[10px] font-bold">
                      {startup.highlight}
                    </span>
                  )}
                </div>

                <h3 className="font-headline-sm text-lg font-bold text-on-surface leading-snug">
                  {startup.name}
                </h3>

                <p className="font-body-sm text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                  {startup.description}
                </p>
              </div>

              <div className="pt-3 border-t border-hairline-light/60 flex items-center justify-between text-xs">
                <span className="text-outline font-medium">Founder(s)</span>
                <span className="font-semibold text-on-surface text-right">{startup.founder}</span>
              </div>
            </ParallaxCard>
          ))}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setPage((p) => (p - 1 + totalPages) % totalPages)}
              aria-label="Previous startups"
              className="w-10 h-10 rounded-full bg-surface-card border border-hairline-light hover:border-primary text-on-surface hover:text-primary flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPage(i)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    safePage === i ? 'w-7 bg-primary' : 'w-2 bg-hairline-light hover:bg-primary/50'
                  }`}
                  aria-label={`Page ${i + 1}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPage((p) => (p + 1) % totalPages)}
              aria-label="Next startups"
              className="w-10 h-10 rounded-full bg-surface-card border border-hairline-light hover:border-primary text-on-surface hover:text-primary flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
