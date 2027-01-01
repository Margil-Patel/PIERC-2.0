import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getEnvVar, parseRssFeed } from './linkedinFeed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PIERC_INSTAGRAM_HANDLE = 'pierc_pu';
export const PIERC_INSTAGRAM_URL = `https://www.instagram.com/${PIERC_INSTAGRAM_HANDLE}/`;
export const DEFAULT_AVATAR = '/images/pierc-logo.jpg';
export const DEFAULT_POST_LIMIT = 6;

const PUBLIC_FEED_PATH = path.resolve(__dirname, '../public/data/instagram-posts.json');
const SRC_FEED_PATH = path.resolve(__dirname, '../src/data/piercInstagramPosts.json');
const SITE_CONTENT_PATH = path.resolve(__dirname, '../public/data/site-content.json');
const MEDIA_ROOT_DIR = path.resolve(__dirname, '../public/media/instagram');
const MAX_LOCAL_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB cap to keep repo bundle fast

function readConfiguredInstagramFeedUrl() {
  try {
    if (!fs.existsSync(SITE_CONTENT_PATH)) return '';
    const parsed = JSON.parse(fs.readFileSync(SITE_CONTENT_PATH, 'utf8'));
    return String(parsed?.instagramFeedUrl || '').trim();
  } catch {
    return '';
  }
}

export function extractInstagramShortcode(value) {
  const m = String(value || '').match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|tv)\/([A-Za-z0-9_-]+)/i);
  return m ? m[1] : '';
}

function toIsoTimestamp(value) {
  if (!value) return null;
  if (typeof value === 'number') {
    const ms = value < 1e12 ? value * 1000 : value;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const parsed = Date.parse(String(value));
  return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
}

export function normalizeInstagramPost(item, idx = 0) {
  let imageUrl =
    item.imageUrl ||
    item.thumbnail_url ||
    item.media_url ||
    item.thumbnail ||
    item.image ||
    null;

  if (!imageUrl && typeof (item.content || item.description) === 'string') {
    const imgMatch = (item.content || item.description).match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch) imageUrl = imgMatch[1];
  }

  const postUrl = item.postUrl || item.permalink || item.link || item.url || PIERC_INSTAGRAM_URL;
  const shortcode = item.shortcode || extractInstagramShortcode(postUrl) || '';

  const rawImages = Array.isArray(item.imageUrls)
    ? item.imageUrls.map((u) => (typeof u === 'string' ? u : u?.url)).filter(Boolean)
    : [];
  const imageUrls = Array.from(new Set(imageUrl ? [imageUrl, ...rawImages] : rawImages)).slice(0, 20);
  if (!imageUrl && imageUrls.length > 0) {
    imageUrl = imageUrls[0];
  }

  const rawText = item.text || item.caption || item.description || item.content || item.title || '';
  const text = String(rawText).replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
  const isoDate =
    toIsoTimestamp(item.publishedAt) ||
    toIsoTimestamp(item.timestamp) ||
    toIsoTimestamp(item.pubDate) ||
    toIsoTimestamp(item.date);

  return {
    id: String(item.id || (shortcode ? `ig:${shortcode}` : postUrl) || `ig-post-${idx}`),
    shortcode,
    authorName: item.authorName || `@${PIERC_INSTAGRAM_HANDLE}`,
    authorAvatar:
      item.authorAvatar && !String(item.authorAvatar).includes('lh3.googleusercontent.com')
        ? item.authorAvatar
        : DEFAULT_AVATAR,
    text,
    imageUrl: imageUrl || null,
    imageUrls,
    videoUrl: item.videoUrl || null,
    mediaType: item.mediaType || (item.videoUrl ? 'video-reel' : imageUrls.length > 1 ? 'carousel' : 'image'),
    publishedAt: isoDate || item.publishedAt || 'Recently',
    postUrl,
    likes: Number.isFinite(Number(item.likes)) ? Number(item.likes) : 0,
    comments: Number.isFinite(Number(item.comments)) ? Number(item.comments) : 0,
  };
}

function dedupeAndSort(posts, limit = DEFAULT_POST_LIMIT) {
  const seen = new Set();
  const unique = [];

  for (const post of posts) {
    const key = post.shortcode ? `ig:${post.shortcode}` : post.id || post.postUrl;
    if (!post.text && !post.imageUrl && !post.videoUrl) continue;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(post);
  }

  unique.sort((a, b) => {
    const ta = Date.parse(a.publishedAt || '');
    const tb = Date.parse(b.publishedAt || '');
    if (!Number.isNaN(ta) && !Number.isNaN(tb)) return tb - ta;
    if (!Number.isNaN(tb)) return 1;
    if (!Number.isNaN(ta)) return -1;
    return 0;
  });

  return unique.slice(0, limit);
}

/**
 * Download external CDN images/videos locally so Instagram CDN expiry (~4-5 days)
 * never breaks thumbnails, carousel slides, or Reels on the site.
 */
async function downloadMediaFile(url, targetPath, maxBytes = 15 * 1024 * 1024) {
  if (!url || !String(url).startsWith('http')) return false;
  if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 0) return true;

  try {
    const head = await fetch(url, { method: 'HEAD' });
    const len = Number(head.headers.get('content-length') || 0);
    if (maxBytes && len > maxBytes) {
      return false;
    }

    const res = await fetch(url);
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || (maxBytes && buf.length > maxBytes)) return false;

    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, buf);
    return true;
  } catch {
    return false;
  }
}

export async function cacheInstagramMediaLocally(posts = []) {
  const cachedPosts = await Promise.all(
    posts.map(async (post, idx) => {
      const folder = post.shortcode || `post-${idx}`;
      const localDir = path.join(MEDIA_ROOT_DIR, folder);

      const sourceImages = Array.isArray(post.imageUrls) && post.imageUrls.length > 0
        ? post.imageUrls
        : post.imageUrl
          ? [post.imageUrl]
          : [];

      const localImages = [];
      for (let i = 0; i < sourceImages.length; i++) {
        const src = sourceImages[i];
        if (!src) continue;
        if (src.startsWith('/media/instagram/')) {
          localImages.push(src);
          continue;
        }
        const filename = `slide-${i + 1}.jpg`;
        const absPath = path.join(localDir, filename);
        const ok = await downloadMediaFile(src, absPath, 5 * 1024 * 1024);
        localImages.push(ok ? `/media/instagram/${folder}/${filename}` : src);
      }

      let localVideo = post.videoUrl || null;
      if (localVideo && localVideo.startsWith('http')) {
        const vidPath = path.join(localDir, 'video.mp4');
        const ok = await downloadMediaFile(localVideo, vidPath, MAX_LOCAL_VIDEO_BYTES);
        if (ok) {
          localVideo = `/media/instagram/${folder}/video.mp4`;
        } else {
          // Avoid storing a temporary 4-day CDN video stream that will expire into a broken element
          localVideo = null;
        }
      }

      return {
        ...post,
        imageUrl: localImages[0] || post.imageUrl || null,
        imageUrls: localImages,
        videoUrl: localVideo,
      };
    })
  );

  // Prune stale shortcode cache directories outside the active top posts
  try {
    if (fs.existsSync(MEDIA_ROOT_DIR)) {
      const activeFolders = new Set(cachedPosts.map((p, idx) => p.shortcode || `post-${idx}`));
      for (const entry of fs.readdirSync(MEDIA_ROOT_DIR)) {
        if (!activeFolders.has(entry)) {
          fs.rmSync(path.join(MEDIA_ROOT_DIR, entry), { recursive: true, force: true });
        }
      }
    }
  } catch {
    // Ignore cleanup errors on read-only filesystems
  }

  return cachedPosts;
}

/**
 * 1. Official Meta Instagram Graph API (Professional/Creator Business account)
 * Requires INSTAGRAM_ACCESS_TOKEN and INSTAGRAM_IG_USER_ID.
 */
export async function fetchFromOfficialInstagramApi({
  accessToken = getEnvVar('INSTAGRAM_ACCESS_TOKEN'),
  igUserId = getEnvVar('INSTAGRAM_IG_USER_ID'),
  limit = DEFAULT_POST_LIMIT,
} = {}) {
  if (!accessToken || !igUserId) return null;

  const fields =
    'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,children{media_type,media_url,thumbnail_url}';
  const url = `https://graph.instagram.com/v21.0/${encodeURIComponent(igUserId)}/media?fields=${encodeURIComponent(fields)}&limit=${limit}&access_token=${encodeURIComponent(accessToken)}`;

  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Instagram Graph API returned ${res.status}`);
  }

  const payload = await res.json();
  const items = Array.isArray(payload.data) ? payload.data : [];
  const normalized = items.map((el, idx) => {
    const children = Array.isArray(el.children?.data) ? el.children.data : [];
    const childImages = children
      .filter((c) => c.media_type !== 'VIDEO' && c.media_url)
      .map((c) => c.media_url);
    const isVideo = el.media_type === 'VIDEO';
    const poster = isVideo ? el.thumbnail_url || null : el.media_url || el.thumbnail_url || null;

    return normalizeInstagramPost(
      {
        id: el.id,
        caption: el.caption || '',
        imageUrl: poster || childImages[0] || null,
        imageUrls: isVideo ? (poster ? [poster] : []) : childImages.length ? childImages : poster ? [poster] : [],
        videoUrl: isVideo ? el.media_url || null : null,
        mediaType: el.media_type === 'CAROUSEL_ALBUM' ? 'carousel' : isVideo ? 'video-reel' : 'image',
        publishedAt: el.timestamp,
        postUrl: el.permalink,
        likes: el.like_count ?? 0,
        comments: el.comments_count ?? 0,
      },
      idx
    );
  });

  return dedupeAndSort(normalized, limit);
}

/**
 * 2. External Instagram RSS / JSON Feed URL (SociableKIT, Juicer, RSS.app, etc.)
 */
export async function fetchFromExternalInstagramFeedUrl(
  feedUrl = readConfiguredInstagramFeedUrl() ||
    getEnvVar('INSTAGRAM_FEED_URL') ||
    getEnvVar('VITE_INSTAGRAM_API_URL'),
  limit = DEFAULT_POST_LIMIT
) {
  if (!feedUrl || feedUrl.includes('YOUR_EMBED_ID') || !feedUrl.trim()) {
    return null;
  }

  const trimmed = feedUrl.trim();
  if (/^https?:\/\/(?:www\.)?instagram\.com\//i.test(trimmed)) {
    throw new Error('Instagram profile URLs cannot act as an RSS/JSON Feed URL directly.');
  }

  const res = await fetch(trimmed, {
    headers: { Accept: 'application/json, application/rss+xml, application/xml, text/xml' },
  });
  if (!res.ok) {
    throw new Error(`Instagram Feed URL returned ${res.status}`);
  }

  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const rawBody = await res.text();
  const trimmedBody = rawBody.trim();
  if (trimmedBody.startsWith('<!DOCTYPE') || trimmedBody.startsWith('<html')) {
    throw new Error('Feed URL returned HTML instead of RSS/JSON.');
  }

  let rawItems = [];
  if (ct.includes('xml') || trimmedBody.startsWith('<')) {
    rawItems = parseRssFeed(rawBody);
  } else {
    const parsed = JSON.parse(rawBody);
    rawItems = Array.isArray(parsed)
      ? parsed
      : parsed.posts || parsed.data || parsed.items || parsed.elements || [];
  }

  if (!rawItems.length) return null;
  return dedupeAndSort(rawItems.map(normalizeInstagramPost), limit);
}

export function readSyncedInstagramFile() {
  for (const candidate of [PUBLIC_FEED_PATH, SRC_FEED_PATH]) {
    if (fs.existsSync(candidate)) {
      const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8'));
      const posts = Array.isArray(parsed.posts) ? parsed.posts : [];
      return {
        ...parsed,
        posts: dedupeAndSort(posts.map(normalizeInstagramPost), DEFAULT_POST_LIMIT),
      };
    }
  }
  return {
    source: 'instagram-synced',
    profileUrl: PIERC_INSTAGRAM_URL,
    syncedAt: new Date().toISOString(),
    posts: [],
  };
}

export function writeSyncedInstagramFiles(posts, source = 'instagram-live') {
  const normalized = dedupeAndSort(posts.map(normalizeInstagramPost), DEFAULT_POST_LIMIT);
  const existing = readSyncedInstagramFile();
  const changed =
    JSON.stringify(
      existing.posts.map((p) => ({
        id: p.id,
        text: p.text,
        imageUrl: p.imageUrl,
        imageUrls: p.imageUrls || [],
        videoUrl: p.videoUrl || null,
        postUrl: p.postUrl,
      }))
    ) !==
    JSON.stringify(
      normalized.map((p) => ({
        id: p.id,
        text: p.text,
        imageUrl: p.imageUrl,
        imageUrls: p.imageUrls || [],
        videoUrl: p.videoUrl || null,
        postUrl: p.postUrl,
      }))
    );

  const payload = {
    source,
    profileUrl: PIERC_INSTAGRAM_URL,
    syncedAt: changed ? new Date().toISOString() : existing.syncedAt || new Date().toISOString(),
    posts: normalized,
  };

  let persisted = 'server';
  try {
    for (const target of [PUBLIC_FEED_PATH, SRC_FEED_PATH]) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, JSON.stringify(payload, null, 2) + '\n', 'utf8');
    }
  } catch (err) {
    console.warn('[Instagram Pipeline] Read-only filesystem, could not write feed JSON:', err.message);
    persisted = 'client-only';
  }

  return { payload, changed, persisted };
}

export async function fetchLiveInstagramPosts({ limit = DEFAULT_POST_LIMIT, feedUrl } = {}) {
  const attempts = [
    { name: 'instagram-official-api', fn: () => fetchFromOfficialInstagramApi({ limit }) },
    { name: 'instagram-feed-url', fn: () => fetchFromExternalInstagramFeedUrl(feedUrl, limit) },
  ];

  for (const attempt of attempts) {
    try {
      const posts = await attempt.fn();
      if (posts && posts.length > 0) {
        return {
          source: attempt.name,
          live: true,
          profileUrl: PIERC_INSTAGRAM_URL,
          syncedAt: new Date().toISOString(),
          posts: posts.slice(0, limit),
        };
      }
    } catch (err) {
      console.warn(`[Instagram Pipeline] ${attempt.name} skipped:`, err.message);
    }
  }

  const cached = readSyncedInstagramFile();
  return {
    source: cached.source || 'instagram-synced',
    live: false,
    profileUrl: PIERC_INSTAGRAM_URL,
    syncedAt: cached.syncedAt,
    posts: (cached.posts || []).slice(0, limit),
  };
}
