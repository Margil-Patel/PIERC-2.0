import bundledLinkedInFeed from '../data/piercLinkedInPosts.json';
import {
  extractPostsArray,
  fetchFeedEndpoint,
  formatRelativeDate,
  getSocialDedupeKey,
  normalizeSocialPost,
  prepareSocialPosts,
} from './socialFeedUtils';

const PIERC_COMPANY_URL = 'https://www.linkedin.com/company/pierc-parul-university/';
const DEFAULT_POST_LIMIT = 6;

export { formatRelativeDate };
export const getPostDedupeKey = getSocialDedupeKey;

export function normalizePost(item, idx = 0) {
  return normalizeSocialPost(item, idx, {
    defaultUrl: PIERC_COMPANY_URL,
    defaultAuthor: 'PIERC',
  });
}

/**
 * Fetch the latest 6 LinkedIn posts for PIERC dynamically.
 * Pipeline order:
 * 1. Explicit overrideFeedUrl (from Admin) or VITE_LINKEDIN_API_URL
 * 2. Live Serverless / Vite Dev Sync API (/api/linkedin-posts)
 * 3. Live Static Synced JSON (/data/linkedin-posts.json updated by CI / sync-linkedin)
 * 4. Bundled synced snapshot (src/data/piercLinkedInPosts.json)
 */
export async function getLatestPosts(limit = DEFAULT_POST_LIMIT, overrideFeedUrl = '') {
  const envApiUrl = import.meta.env.VITE_LINKEDIN_API_URL;
  const candidateUrls = [];

  const feedUrl =
    (overrideFeedUrl &&
    overrideFeedUrl.trim() &&
    !/^https?:\/\/(?:www\.)?linkedin\.com\//i.test(overrideFeedUrl.trim())
      ? overrideFeedUrl.trim()
      : '') ||
    (envApiUrl && !envApiUrl.includes('YOUR_EMBED_ID') && envApiUrl.trim() !== ''
      ? envApiUrl.trim()
      : '');

  if (feedUrl) {
    candidateUrls.push({ url: feedUrl, options: { cache: 'no-store' } });
  }

  candidateUrls.push(
    { url: `/api/linkedin-posts?limit=${limit}`, options: { cache: 'no-store' } },
    { url: '/data/linkedin-posts.json', options: { cache: 'no-store' } }
  );

  for (const candidate of candidateUrls) {
    try {
      const data = await fetchFeedEndpoint(candidate.url, PIERC_COMPANY_URL, candidate.options);
      const rawList = extractPostsArray(data);
      if (rawList.length > 0) {
        return prepareSocialPosts(rawList, limit, normalizePost);
      }
    } catch {
      // Fall through to the next pipeline tier
    }
  }

  const fallbackPosts = extractPostsArray(bundledLinkedInFeed);
  return prepareSocialPosts(fallbackPosts, limit, normalizePost);
}

export default {
  getLatestPosts,
  normalizePost,
};
