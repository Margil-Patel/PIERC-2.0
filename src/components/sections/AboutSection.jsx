import React, { useState } from 'react';
import { useSiteData } from '../../context/SiteDataContext';
import ParallaxCard from '../common/ParallaxCard';

export default function AboutSection() {
  const [activeTab, setActiveTab] = useState('vision');
  const { siteData } = useSiteData();
  const about = siteData.about || {};
  const missionPoints = Array.isArray(about.missionPoints) ? about.missionPoints : [];

  return (
    <section
      id="about-pierc"
      className="w-full bg-surface py-16 lg:py-24 border-b border-hairline-light overflow-hidden"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Eyebrow */}
        <div className="mb-10 space-y-2.5">
          <div className="reveal-eyebrow font-label-caps uppercase tracking-widest text-primary font-semibold text-[11px] flex items-center gap-2.5">
            <span className="reveal-eyebrow-line bg-primary" />
            <span>{about.eyebrow || 'About Us'}</span>
          </div>
          <h2 className="reveal-heading font-headline-xl text-2xl sm:text-3xl lg:text-4xl text-on-surface font-extrabold tracking-tight">
            {about.heading || 'Ideation – Innovation – Incubation'}
          </h2>
        </div>

        {/* 2-Column Split: Video + Narrative & Vision/Mission */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Official PIERC Overview Video & Quick Facts */}
          <div className="lg:col-span-5 space-y-5">
            <ParallaxCard
              index={0}
              className="rounded-3xl overflow-hidden bg-slate-950 border border-hairline-light shadow-md"
            >
              <div className="relative w-full aspect-video">
                <iframe
                  className="w-full h-full"
                  src={about.videoUrl || 'https://www.youtube.com/embed/7egGSvYXBP8'}
                  title="About PIERC - Parul Innovation and Entrepreneurship Research Centre"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </ParallaxCard>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-surface-card border border-hairline-light shadow-2xs">
                <span className="font-label-code text-[11px] uppercase tracking-wider text-primary font-bold block">
                  Est. 2013
                </span>
                <p className="font-headline-sm text-sm font-bold text-on-surface mt-1">
                  Entrepreneurship Development Cell
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-card border border-hairline-light shadow-2xs">
                <span className="font-label-code text-[11px] uppercase tracking-wider text-primary font-bold block">
                  Inc. 2015
                </span>
                <p className="font-headline-sm text-sm font-bold text-on-surface mt-1">
                  Section 8 Incubator (PIERC)
                </p>
              </div>
            </div>

            {/* Recognitions & Accreditations */}
            <div className="p-4 rounded-2xl bg-surface-card border border-hairline-light shadow-2xs space-y-2.5">
              <span className="font-label-code text-[10px] uppercase tracking-wider text-primary font-bold block">
                Recognised Where It Counts
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'NAAC A++',
                  'NIRF Innovation Top 50',
                  'IIC 4-Star Rating',
                  'AICTE Approved',
                  'Center of Excellence',
                  'PAN India Founders Welcome',
                ].map((badge) => (
                  <span
                    key={badge}
                    className="px-2.5 py-1 rounded-full bg-surface-container text-[11px] font-semibold text-on-surface border border-hairline-light"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Story + Interactive Vision / Mission */}
          <div className="lg:col-span-7 space-y-8">
            <p className="reveal-desc font-body-lg text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {about.description}
            </p>

            {/* Vision & Mission Card */}
            <div className="p-6 sm:p-7 rounded-3xl bg-surface-card border border-hairline-light shadow-sm space-y-5">
              <div className="flex flex-wrap items-center gap-2.5 border-b border-hairline-light pb-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('vision')}
                  className={`px-5 py-2 rounded-xl text-xs font-label-caps uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    activeTab === 'vision'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-surface-container text-on-surface-variant hover:text-primary'
                  }`}
                >
                  Vision
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('mission')}
                  className={`px-5 py-2 rounded-xl text-xs font-label-caps uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    activeTab === 'mission'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-surface-container text-on-surface-variant hover:text-primary'
                  }`}
                >
                  Mission
                </button>
              </div>

              {activeTab === 'vision' ? (
                <div className="space-y-3">
                  <h3 className="font-headline-sm text-lg font-bold text-primary">
                    Our Vision
                  </h3>
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-primary text-[22px] mt-0.5 shrink-0">
                      visibility
                    </span>
                    <p className="font-body-md text-sm sm:text-base text-on-surface leading-relaxed">
                      {about.vision}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="font-headline-sm text-lg font-bold text-primary">
                    Our Mission
                  </h3>
                  <ul className="space-y-3">
                    {missionPoints.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="material-symbols-outlined text-primary text-[20px] mt-0.5 shrink-0">
                          check_circle
                        </span>
                        <span className="font-body-md text-sm text-on-surface-variant leading-relaxed">
                          {point}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
