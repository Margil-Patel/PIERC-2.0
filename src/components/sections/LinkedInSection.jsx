import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSiteData } from '../../context/SiteDataContext';
import { getLatestPosts, getPostDedupeKey, normalizePost } from '../../services/linkedinService';
import SocialFeedSection from './SocialFeedSection';

const MAX_POSTS = 6;

export default function LinkedInSection() {
  const { siteData } = useSiteData();
  const customAnnouncements = useMemo(
    () => siteData.customAnnouncements || [],
    [siteData.customAnnouncements]
  );
  const linkedinFeedUrl = siteData.linkedinFeedUrl || '';
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadPosts = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      setError(false);
      const data = await getLatestPosts(MAX_POSTS, linkedinFeedUrl);
      const customNormalized = (Array.isArray(customAnnouncements) ? customAnnouncements : []).map(
        (item, idx) => normalizePost(item, idx)
      );
      const seen = new Set();
      const merged = [];
      for (const item of [...customNormalized, ...(Array.isArray(data) ? data : [])]) {
        const key = getPostDedupeKey(item);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        merged.push(item);
      }
      merged.sort((a, b) => (b._timestampMs || 0) - (a._timestampMs || 0));
      setPosts(merged.slice(0, MAX_POSTS));
    } catch (err) {
      console.error('LinkedInSection Error:', err);
      if (!silent) setError(true);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [customAnnouncements, linkedinFeedUrl]);

  useEffect(() => {
    loadPosts();
    const handleFocus = () => loadPosts({ silent: true });
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadPosts]);

  return (
    <SocialFeedSection
      id="latest-from-pierc"
      eyebrow="LATEST UPDATES"
      heading="Latest from PIERC"
      description="Real-time updates directly from Parul Innovation & Entrepreneurship Research Centre LinkedIn Page."
      posts={posts}
      loading={loading}
      error={error}
      platform="linkedin"
      followLabel="Follow PIERC on LinkedIn"
      followUrl="https://www.linkedin.com/company/pierc-parul-university/"
      followIcon={
        <svg className="w-4 h-4 fill-current text-[#0A66C2] group-hover:text-white transition-colors" viewBox="0 0 24 24">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.25V10.9H6.46M7.86 6.66a1.6 1.6 0 0 0-1.6 1.6 1.6 1.6 0 0 0 1.6 1.6 1.6 1.6 0 0 0 1.6-1.6 1.6 1.6 0 0 0-1.6-1.6Z" />
        </svg>
      }
    />
  );
}
