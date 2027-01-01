import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSiteData } from '../../context/SiteDataContext';
import {
  getInstagramDedupeKey,
  getLatestInstagramPosts,
  normalizeInstagramPost,
} from '../../services/instagramService';
import SocialFeedSection from './SocialFeedSection';

const MAX_POSTS = 6;

export default function InstagramSection() {
  const { siteData } = useSiteData();
  const customInstagramPosts = useMemo(
    () => siteData.customInstagramPosts || [],
    [siteData.customInstagramPosts]
  );
  const instagramFeedUrl = siteData.instagramFeedUrl || '';
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadPosts = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      setError(false);
      const data = await getLatestInstagramPosts(MAX_POSTS, instagramFeedUrl);
      const customNormalized = (Array.isArray(customInstagramPosts) ? customInstagramPosts : []).map(
        (item, idx) => normalizeInstagramPost(item, idx)
      );
      const seen = new Set();
      const merged = [];
      for (const item of [...customNormalized, ...(Array.isArray(data) ? data : [])]) {
        const key = getInstagramDedupeKey(item);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        merged.push(item);
      }
      merged.sort((a, b) => (b._timestampMs || 0) - (a._timestampMs || 0));
      setPosts(merged.slice(0, MAX_POSTS));
    } catch (err) {
      console.error('InstagramSection Error:', err);
      if (!silent) setError(true);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [customInstagramPosts, instagramFeedUrl]);

  useEffect(() => {
    loadPosts();
    const handleFocus = () => loadPosts({ silent: true });
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadPosts]);

  return (
    <SocialFeedSection
      id="latest-instagram"
      eyebrow="INSTAGRAM COMMUNITY"
      heading="Latest on Instagram"
      description="Reels, founder moments, and event highlights straight from @pierc_pu on Instagram."
      posts={posts}
      loading={loading}
      error={error}
      platform="instagram"
      followLabel="Follow @pierc_pu"
      followUrl="https://www.instagram.com/pierc_pu/"
      followIcon={
        <svg className="w-4 h-4 fill-current text-[#DD2A7B] group-hover:text-white transition-colors" viewBox="0 0 24 24">
          <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z" />
        </svg>
      }
    />
  );
}
