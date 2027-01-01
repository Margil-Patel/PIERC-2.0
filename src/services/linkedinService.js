import bundledLinkedInFeed from '../data/piercLinkedInPosts.json';

const PIERC_COMPANY_URL = 'https://www.linkedin.com/company/pierc-parul-university/';
const DEFAULT_AVATAR = '/images/pierc-logo.jpg';
const DEFAULT_POST_LIMIT = 6;

export function formatRelativeDate(value) {
  if (!value) return 'Recently';
  const parsed = Date.parse(String(value));
  if (Number.isNaN(parsed)) return String(value);

  const diffMs = Date.now() - parsed;
  if (diffMs < 0) return 'Just now';

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;

  return new Date(parsed).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function decodeEntities(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function parseBrowserRss(xmlText) {
  const items = [];
  const itemRegex = /<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi;
  let match;
  while ((match = itemRegex.exec(xmlText)) !== null) {
    const block = match[1];
    const readTag = (tag) => {
      const m = block.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return m ? m[1] : '';
    };
    const linkAttr = block.match(/<link\b[^>]*href=["']([^"']+)["']/i)?.[1];
    const mediaAttr =
      block.match(/<(?:media:content|enclosure)\b[^>]*url=["']([^"']+)["']/i)?.[1] ||
      block.match(/<media:thumbnail\b[^>]*url=["']([^"']+)["']/i)?.[1];

    items.push({
      id: decodeEntities(readTag('guid') || readTag('id') || readTag('link') || linkAttr || ''),
      text: decodeEntities(readTag('content:encoded') || readTag('description') || readTag('summary') || readTag('title')),
      imageUrl: mediaAttr ? decodeEntities(mediaAttr) : null,
      publishedAt: readTag('pubDate') || readTag('published') || readTag('updated'),
      postUrl: decodeEntities(readTag('link') || linkAttr || PIERC_COMPANY_URL),
    });
  }
  return items;
}

export function normalizePost(item, idx = 0) {
  let imageUrl =
    item.imageUrl ||
    item.media_url ||
    item.thumbnail ||
    item.image ||
    item.picture ||
    (item.enclosure && (item.enclosure.url || item.enclosure.link));

  if (!imageUrl && typeof item.content === 'string') {
    const imgMatch = item.content.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch) imageUrl = decodeEntities(imgMatch[1]);
  }

  const rawText = item.text || item.commentary || item.description || item.content || item.title || '';
  const text = decodeEntities(rawText).replace(/<[^>]*>?/gm, '').trim();

  const rawLink = item.postUrl || item.link || item.url || '';
  const postUrl =
    rawLink ||
    (item.id && String(item.id).startsWith('urn:li:')
      ? `https://www.linkedin.com/feed/update/${item.id}/`
      : PIERC_COMPANY_URL);
  const rawTimestamp = item.publishedAt || item.pubDate || item.date || item.created_time || '';
  const timestampMs = Date.parse(String(rawTimestamp));

  const rawAvatar = item.authorAvatar || '';
  const authorAvatar =
    rawAvatar && !rawAvatar.includes('lh3.googleusercontent.com') ? rawAvatar : DEFAULT_AVATAR;

  return {
    id: item.id || `post-${idx}`,
    authorName: item.authorName || item.author || 'PIERC',
    authorAvatar,
    text,
    imageUrl: imageUrl || null,
    publishedAt: formatRelativeDate(rawTimestamp),
    _timestampMs: Number.isNaN(timestampMs) ? 0 : timestampMs,
    postUrl,
    likes: Number.isFinite(Number(item.likes)) ? Number(item.likes) : 0,
    comments: Number.isFinite(Number(item.comments)) ? Number(item.comments) : 0,
  };
}

function extractPostsArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  return payload.posts || payload.data || payload.items || payload.elements || [];
}

export function getPostDedupeKey(post) {
  const candidates = [post?.id, post?.postUrl].filter(Boolean);
  for (const c of candidates) {
    const m = String(c).match(/(?:activity|ugcPost|share)[:/-](\d+)/i);
    if (m) return `li:${m[1]}`;
  }
  return String(post?.id || post?.postUrl || post?.text || '').replace(/\/+$/, '').toLowerCase();
}

function preparePosts(rawList, limit = DEFAULT_POST_LIMIT) {
  const seen = new Set();
  const normalized = [];

  for (let i = 0; i < rawList.length; i++) {
    const post = normalizePost(rawList[i], i);
    if (!post.text && !post.imageUrl) continue;
    const key = getPostDedupeKey(post);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    normalized.push(post);
  }

  return normalized.sort((a, b) => b._timestampMs - a._timestampMs).slice(0, limit);
}

async function fetchFeedEndpoint(url, options = {}) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json, application/rss+xml, application/xml, text/xml' },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`Endpoint ${url} returned ${response.status}`);
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawBody = await response.text();
  const trimmed = rawBody.trim();

  // Guard against SPA HTML fallback returning index.html
  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
    throw new Error(`Endpoint ${url} returned HTML SPA fallback`);
  }

  if (contentType.includes('xml') || trimmed.startsWith('<')) {
    return { posts: parseBrowserRss(rawBody) };
  }

  return JSON.parse(rawBody);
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
      const data = await fetchFeedEndpoint(candidate.url, candidate.options);
      const rawList = extractPostsArray(data);
      if (rawList.length > 0) {
        return preparePosts(rawList, limit);
      }
    } catch {
      // Fall through to the next pipeline tier
    }
  }

  const fallbackPosts = extractPostsArray(bundledLinkedInFeed);
  return preparePosts(fallbackPosts, limit);
}

export default {
  getLatestPosts,
  normalizePost,
};
