import bundledInstagramFeed from '../data/piercInstagramPosts.json';
import {
  extractPostsArray,
  fetchFeedEndpoint,
  formatRelativeDate,
  getSocialDedupeKey,
  normalizeSocialPost,
  prepareSocialPosts,
} from './socialFeedUtils';

const PIERC_INSTAGRAM_URL = 'https://www.instagram.com/pierc_pu/';
const DEFAULT_POST_LIMIT = 6;

export { formatRelativeDate };
export const getInstagramDedupeKey = getSocialDedupeKey;

export function normalizeInstagramPost(item, idx = 0) {
  return normalizeSocialPost(item, idx, {
    defaultUrl: PIERC_INSTAGRAM_URL,
    defaultAuthor: '@pierc_pu',
  });
}

/**
 * Fetch the latest 6 non-pinned Instagram posts/Reels for @pierc_pu dynamically.
 * Pipeline order:
 * 1. Explicit overrideFeedUrl (from Admin) or VITE_INSTAGRAM_API_URL
 * 2. Live Serverless / Vite Dev Sync API (/api/instagram-posts)
 * 3. Live Static Synced JSON (/data/instagram-posts.json)
 * 4. Bundled synced snapshot (src/data/piercInstagramPosts.json)
 */
export async function getLatestInstagramPosts(limit = DEFAULT_POST_LIMIT, overrideFeedUrl = '') {
  const envApiUrl = import.meta.env.VITE_INSTAGRAM_API_URL;
  const candidateUrls = [];

  const feedUrl =
    (overrideFeedUrl &&
    overrideFeedUrl.trim() &&
    !/^https?:\/\/(?:www\.)?instagram\.com\//i.test(overrideFeedUrl.trim())
      ? overrideFeedUrl.trim()
      : '') ||
    (envApiUrl && !envApiUrl.includes('YOUR_EMBED_ID') && envApiUrl.trim() !== ''
      ? envApiUrl.trim()
      : '');

  if (feedUrl) {
    candidateUrls.push({ url: feedUrl, options: { cache: 'no-store' } });
  }

  candidateUrls.push(
    { url: `/api/instagram-posts?limit=${limit}`, options: { cache: 'no-store' } },
    { url: '/data/instagram-posts.json', options: { cache: 'no-store' } }
  );

  for (const candidate of candidateUrls) {
    try {
      const data = await fetchFeedEndpoint(candidate.url, PIERC_INSTAGRAM_URL, candidate.options);
      const rawList = extractPostsArray(data);
      if (rawList.length > 0) {
        return prepareSocialPosts(rawList, limit, normalizeInstagramPost);
      }
    } catch {
      // Fall through to the next pipeline tier
    }
  }

  const fallbackPosts = extractPostsArray(bundledInstagramFeed);
  return prepareSocialPosts(fallbackPosts, limit, normalizeInstagramPost);
}

export default {
  getLatestInstagramPosts,
  normalizeInstagramPost,
};
