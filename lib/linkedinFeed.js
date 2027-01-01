import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PIERC_COMPANY_SLUG = 'pierc-parul-university';
export const PIERC_COMPANY_URL = `https://www.linkedin.com/company/${PIERC_COMPANY_SLUG}/`;
export const DEFAULT_LINKEDIN_FEED_URL = '';
export const DEFAULT_AVATAR = '/images/pierc-logo.jpg';
export const DEFAULT_POST_LIMIT = 6;

const ENV_PATH = path.resolve(__dirname, '../.env');
const PUBLIC_FEED_PATH = path.resolve(__dirname, '../public/data/linkedin-posts.json');
const SRC_FEED_PATH = path.resolve(__dirname, '../src/data/piercLinkedInPosts.json');
const SITE_CONTENT_PATH = path.resolve(__dirname, '../public/data/site-content.json');

function readDotEnv() {
  if (!fs.existsSync(ENV_PATH)) return {};
  const lines = fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/);
  const result = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    result[key] = val;
  }
  return result;
}

export function getEnvVar(name) {
  if (process.env[name]) return process.env[name];
  const dotEnv = readDotEnv();
  return dotEnv[name] || '';
}

function readConfiguredFeedUrlFromSiteContent() {
  try {
    if (!fs.existsSync(SITE_CONTENT_PATH)) return '';
    const parsed = JSON.parse(fs.readFileSync(SITE_CONTENT_PATH, 'utf8'));
    return String(parsed?.linkedinFeedUrl || '').trim();
  } catch {
    return '';
  }
}

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripHtml(str = '') {
  return decodeHtmlEntities(str).replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
}

function toIsoTimestamp(value) {
  if (!value) return null;
  if (typeof value === 'number') {
    const ms = value < 1e12 ? value * 1000 : value;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const parsed = Date.parse(String(value));
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString();
  }
  return null;
}

export function normalizeLinkedInPost(item, idx = 0) {
  let imageUrl =
    item.imageUrl ||
    item.media_url ||
    item.thumbnail ||
    item.image ||
    item.picture ||
    item.media?.url ||
    item.enclosure?.url ||
    item.enclosure?.link ||
    null;

  if (!imageUrl && typeof (item.content || item.description) === 'string') {
    const html = item.content || item.description;
    const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch) imageUrl = decodeHtmlEntities(imgMatch[1]);
  }

  const rawText = item.text || item.commentary || item.description || item.content || item.title || '';
  const text = rawText.includes('<') ? stripHtml(rawText) : decodeHtmlEntities(rawText).trim();

  const postUrl =
    item.postUrl ||
    item.link ||
    item.url ||
    item.permalink ||
    (item.id && String(item.id).startsWith('urn:li:')
      ? `https://www.linkedin.com/feed/update/${item.id}/`
      : PIERC_COMPANY_URL);

  const isoDate =
    toIsoTimestamp(item.publishedAt) ||
    toIsoTimestamp(item.pubDate) ||
    toIsoTimestamp(item.isoDate) ||
    toIsoTimestamp(item.createdAt) ||
    toIsoTimestamp(item.created_time) ||
    toIsoTimestamp(item.date);

  const rawImages = Array.isArray(item.imageUrls)
    ? item.imageUrls
        .map((u) => (typeof u === 'string' ? u : u?.url))
        .filter((u) => u && !String(u).includes('static.licdn.com/aero-v1/'))
        .map((u) => decodeHtmlEntities(u))
    : [];
  const imageUrls = Array.from(new Set(rawImages)).slice(0, 20);
  if (!imageUrl && imageUrls.length > 0) {
    imageUrl = imageUrls[0];
  } else if (imageUrl && !imageUrls.includes(imageUrl)) {
    imageUrls.unshift(imageUrl);
  }

  return {
    id: String(item.id || item.guid || postUrl || `post-${idx}`),
    authorName: item.authorName || item.author || 'PIERC',
    authorAvatar:
      item.authorAvatar && !String(item.authorAvatar).includes('lh3.googleusercontent.com')
        ? item.authorAvatar
        : DEFAULT_AVATAR,
    text,
    imageUrl: imageUrl || null,
    imageUrls: imageUrls.slice(0, 20),
    videoUrl: item.videoUrl || null,
    publishedAt: isoDate || item.publishedAt || 'Recently',
    postUrl,
    likes: Number.isFinite(Number(item.likes)) ? Number(item.likes) : 0,
    comments: Number.isFinite(Number(item.comments)) ? Number(item.comments) : 0,
  };
}

export function parseRssFeed(xmlText) {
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

    const title = readTag('title');
    const description = readTag('content:encoded') || readTag('description') || readTag('summary') || readTag('content');
    const link = decodeHtmlEntities(readTag('link') || linkAttr || '');
    const pubDate = readTag('pubDate') || readTag('published') || readTag('updated') || readTag('dc:date');
    const guid = stripHtml(readTag('guid') || readTag('id')) || link;

    items.push({
      id: guid,
      title,
      description,
      link: link || PIERC_COMPANY_URL,
      imageUrl: mediaAttr ? decodeHtmlEntities(mediaAttr) : null,
      publishedAt: pubDate,
      authorName: 'PIERC',
      authorAvatar: DEFAULT_AVATAR,
    });
  }

  return items;
}

function extractActivityKey(item) {
  const candidates = [item?.id, item?.postUrl, item?.link, item?.url].filter(Boolean);
  for (const c of candidates) {
    const m = String(c).match(/(?:activity|ugcPost|share)[:/-](\d+)/i);
    if (m) return `li:${m[1]}`;
  }
  return String(item?.id || item?.postUrl || '').replace(/\/+$/, '').toLowerCase();
}

function dedupeAndSort(posts, limit = DEFAULT_POST_LIMIT) {
  const seen = new Set();
  const unique = [];

  for (const post of posts) {
    const key = extractActivityKey(post);
    if (!post.text && !post.imageUrl) continue;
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

function extractVideoFromHtml(html) {
  const vidTags = [...String(html || '').matchAll(/<video\b[^>]*>/gi)].map((m) => m[0]);
  for (const tag of vidTags) {
    const rawPoster = tag.match(/data-poster-url=["']([^"']+)["']/i)?.[1];
    const posterUrl =
      rawPoster && !rawPoster.includes('static.licdn.com/aero-v1/')
        ? decodeHtmlEntities(rawPoster)
        : null;
    const rawDs = tag.match(/data-sources=["']([^"']+)["']/i)?.[1];
    if (!rawDs) continue;
    try {
      const parsed = JSON.parse(decodeHtmlEntities(rawDs).replace(/&quot;/g, '"'));
      const mp4s = Array.isArray(parsed)
        ? parsed.filter((s) => s?.src && String(s.type || '').includes('mp4'))
        : [];
      if (mp4s.length > 0) {
        mp4s.sort((a, b) => (Number(a['data-bitrate']) || 0) - (Number(b['data-bitrate']) || 0));
        return { videoUrl: decodeHtmlEntities(mp4s[0].src), posterUrl };
      }
    } catch {
      // Ignore malformed data-sources JSON
    }
  }
  return { videoUrl: null, posterUrl: null };
}

function decodeLinkedInActivityDate(value) {
  const m = String(value || '').match(/(?:activity|ugcPost|share)[:/-](\d+)/i);
  if (!m) return null;
  try {
    const ms = Number(BigInt(m[1]) >> 22n);
    if (ms > 1500000000000 && ms < 2500000000000) {
      return new Date(ms).toISOString();
    }
  } catch {
    // Ignore BigInt parse failure
  }
  return null;
}

/**
 * Extract post metadata from a public LinkedIn post URL (works without API keys).
 */
export async function fetchLinkedInPostByUrl(postUrl) {
  const cleanUrl = String(postUrl || '').trim();
  if (!cleanUrl || !cleanUrl.includes('linkedin.com/')) {
    throw new Error('Please provide a valid LinkedIn post URL.');
  }

  if (/linkedin\.com\/company\//i.test(cleanUrl)) {
    throw new Error(
      'That is a LinkedIn company page URL, not an individual post URL. Open the post on LinkedIn, click "..." -> "Copy link to post", and paste that link.'
    );
  }

  const res = await fetch(cleanUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!res.ok) {
    throw new Error(`LinkedIn post URL returned HTTP ${res.status}`);
  }

  const html = await res.text();
  if (
    html.includes('linkedin.com/authwall') ||
    /<title>\s*(Sign In|LinkedIn Login|Security Verification)/i.test(html)
  ) {
    throw new Error('LinkedIn gated that post URL behind sign-in. Paste its text/image via "+ Add Pinned Post" instead.');
  }

  const rawOgImg = html.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1];
  const ogImg =
    rawOgImg && !rawOgImg.includes('static.licdn.com/aero-v1/') ? decodeHtmlEntities(rawOgImg) : null;
  const { videoUrl, posterUrl } = extractVideoFromHtml(html);

  const ldMatches = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];

  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1]);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      for (const entry of list) {
        if (entry['@type'] === 'SocialMediaPosting' || entry.articleBody) {
          const stats = Array.isArray(entry.interactionStatistic) ? entry.interactionStatistic : [];
          const likesStat = stats.find((s) => String(s.interactionType).includes('LikeAction'));
          const commentsStat = stats.find((s) => String(s.interactionType).includes('CommentAction'));
          const activityMatch = cleanUrl.match(/(?:activity|ugcPost|share)[:/-](\d+)/i);
          const id = activityMatch ? `urn:li:activity:${activityMatch[1]}` : entry['@id'] || cleanUrl;
          const rawLdImages = Array.isArray(entry.image)
            ? entry.image.map((item) => item?.url || item)
            : [entry.image?.url || entry.image];
          const decodedImages = rawLdImages
            .filter((img) => img && !String(img).includes('static.licdn.com/aero-v1/'))
            .map((img) => decodeHtmlEntities(img))
            .slice(0, 20);
          const primaryImage = posterUrl || decodedImages[0] || ogImg || null;

          return normalizeLinkedInPost({
            id,
            authorName: 'PIERC',
            authorAvatar: DEFAULT_AVATAR,
            text: entry.articleBody || entry.description || entry.headline || '',
            imageUrl: primaryImage,
            imageUrls: videoUrl ? (primaryImage ? [primaryImage] : []) : decodedImages,
            videoUrl,
            publishedAt: entry.datePublished || decodeLinkedInActivityDate(cleanUrl) || new Date().toISOString(),
            postUrl: entry['@id'] || cleanUrl,
            likes: likesStat?.userInteractionCount ?? 0,
            comments: commentsStat?.userInteractionCount ?? 0,
          });
        }
      }
    } catch {
      // Ignore invalid JSON-LD block
    }
  }

  const ogDesc = html.match(/property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1];
  if (!ogDesc && !ogImg && !videoUrl) {
    throw new Error('Could not extract post content from that LinkedIn URL (it may require sign-in).');
  }

  const activityMatch = cleanUrl.match(/(?:activity|ugcPost|share)[:/-](\d+)/i);
  const derivedIso = decodeLinkedInActivityDate(cleanUrl);
  return normalizeLinkedInPost({
    id: activityMatch ? `urn:li:activity:${activityMatch[1]}` : cleanUrl,
    authorName: 'PIERC',
    authorAvatar: DEFAULT_AVATAR,
    text: decodeHtmlEntities(ogDesc || ''),
    imageUrl: posterUrl || ogImg,
    videoUrl,
    publishedAt: derivedIso || new Date().toISOString(),
    postUrl: cleanUrl,
  });
}

/**
 * 1. Official LinkedIn Community Management / Posts API
 * Requires LINKEDIN_ACCESS_TOKEN and LINKEDIN_ORG_ID (or LINKEDIN_ORG_URN).
 */
function getLinkedInApiHeaders(accessToken) {
  return {
    Authorization: `Bearer ${accessToken}`,
    'LinkedIn-Version': getEnvVar('LINKEDIN_API_VERSION') || '202611',
    'X-Restli-Protocol-Version': '2.0.0',
    Accept: 'application/json',
  };
}

async function refreshLinkedInAccessToken() {
  const refreshToken = getEnvVar('LINKEDIN_REFRESH_TOKEN');
  const clientId = getEnvVar('LINKEDIN_CLIENT_ID');
  const clientSecret = getEnvVar('LINKEDIN_CLIENT_SECRET');
  if (!refreshToken || !clientId || !clientSecret) return '';

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch('https://www.linkedin.com/oauth/v2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!res.ok) return '';
  const data = await res.json();
  return data.access_token || '';
}

async function resolveLinkedInMediaUrl(urn, accessToken) {
  if (!urn) return null;
  const raw = String(urn);
  const isImage = raw.startsWith('urn:li:image:');
  const isVideo = raw.startsWith('urn:li:video:');
  if (!isImage && !isVideo) return null;

  const endpoint = isImage
    ? `https://api.linkedin.com/rest/images/${encodeURIComponent(raw)}`
    : `https://api.linkedin.com/rest/videos/${encodeURIComponent(raw)}`;

  try {
    const res = await fetch(endpoint, { headers: getLinkedInApiHeaders(accessToken) });
    if (!res.ok) return null;
    const data = await res.json();
    return data.downloadUrl || data.thumbnail || null;
  } catch {
    return null;
  }
}

export async function fetchFromOfficialLinkedInApi({
  accessToken = getEnvVar('LINKEDIN_ACCESS_TOKEN'),
  orgId = getEnvVar('LINKEDIN_ORG_ID'),
  orgUrn = getEnvVar('LINKEDIN_ORG_URN'),
  limit = DEFAULT_POST_LIMIT,
} = {}) {
  const cleanOrg = String(orgUrn || orgId || '').trim();
  const authorUrn = cleanOrg
    ? cleanOrg.startsWith('urn:li:')
      ? cleanOrg
      : `urn:li:organization:${cleanOrg}`
    : '';
  let activeToken = String(accessToken || '').trim();
  if (!activeToken || !authorUrn) return null;

  const url = `https://api.linkedin.com/rest/posts?author=${encodeURIComponent(authorUrn)}&q=author&count=${limit}&sortBy=LAST_MODIFIED`;
  let res = await fetch(url, { headers: getLinkedInApiHeaders(activeToken) });

  if (res.status === 401) {
    const refreshed = await refreshLinkedInAccessToken();
    if (refreshed) {
      activeToken = refreshed;
      res = await fetch(url, { headers: getLinkedInApiHeaders(activeToken) });
    }
  }

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('LinkedIn access token expired or invalid — re-authorize your LinkedIn Developer App.');
    }
    throw new Error(`Official LinkedIn API returned ${res.status}`);
  }

  const payload = await res.json();
  const elements = Array.isArray(payload.elements) ? payload.elements : [];
  const normalized = await Promise.all(
    elements.map(async (el, idx) => {
      const postUrl = el.id ? `https://www.linkedin.com/feed/update/${el.id}/` : PIERC_COMPANY_URL;
      const mediaId = el.content?.media?.id || el.content?.multiImage?.images?.[0]?.id || '';
      let imageUrl = (await resolveLinkedInMediaUrl(mediaId, activeToken)) || el.content?.article?.thumbnail || null;

      if (!imageUrl && postUrl.includes('urn:li:')) {
        try {
          const fallback = await fetchLinkedInPostByUrl(postUrl);
          imageUrl = fallback?.imageUrl || null;
        } catch {
          // Ignore enrichment error
        }
      }

      return normalizeLinkedInPost(
        {
          id: el.id,
          commentary: el.commentary,
          publishedAt: el.publishedAt || el.createdAt,
          postUrl,
          imageUrl,
        },
        idx
      );
    })
  );

  return dedupeAndSort(normalized, limit);
}

/**
 * 2. External LinkedIn Feed JSON / RSS URL (SociableKIT, Juicer, Curator, RSS.app, Apify)
 */
export async function fetchFromExternalFeedUrl(
  feedUrl = readConfiguredFeedUrlFromSiteContent() ||
    getEnvVar('LINKEDIN_FEED_URL') ||
    getEnvVar('VITE_LINKEDIN_API_URL') ||
    DEFAULT_LINKEDIN_FEED_URL,
  limit = DEFAULT_POST_LIMIT
) {
  if (!feedUrl || feedUrl.includes('YOUR_EMBED_ID') || !feedUrl.trim()) {
    return null;
  }

  const trimmedUrl = feedUrl.trim();
  if (/^https?:\/\/(?:www\.)?linkedin\.com\//i.test(trimmedUrl)) {
    throw new Error(
      'LinkedIn company/post URLs cannot be used as an RSS/JSON Feed URL directly. Use an RSS.app, SociableKIT, Juicer, or Curator feed URL instead.'
    );
  }

  const res = await fetch(trimmedUrl, {
    headers: { Accept: 'application/json, application/rss+xml, application/xml, text/xml' },
  });

  if (!res.ok) {
    if (res.status === 402) {
      throw new Error('Feed URL returned HTTP 402 (RSS.app trial/plan expired). Configure a new feed or import post URLs directly.');
    }
    throw new Error(`Feed URL returned ${res.status}`);
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawBody = await res.text();
  const trimmedBody = rawBody.trim();

  if (trimmedBody.startsWith('<!DOCTYPE') || trimmedBody.startsWith('<html')) {
    throw new Error('Feed URL returned an HTML webpage instead of RSS/XML or JSON.');
  }

  let rawItems = [];
  if (contentType.includes('xml') || trimmedBody.startsWith('<')) {
    rawItems = parseRssFeed(rawBody);
  } else {
    const parsed = JSON.parse(rawBody);
    rawItems = Array.isArray(parsed)
      ? parsed
      : parsed.posts || parsed.data || parsed.items || parsed.elements || [];
  }

  if (!rawItems.length) return null;
  return dedupeAndSort(rawItems.map(normalizeLinkedInPost), limit);
}

/**
 * 3. Public LinkedIn Company Page HTML parser (best-effort when unblocked)
 */
export async function fetchFromPublicCompanyPage(limit = DEFAULT_POST_LIMIT) {
  const res = await fetch(`${PIERC_COMPANY_URL}posts/?feedView=all`, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!res.ok) {
    return null;
  }

  const html = await res.text();
  if (!html || html.includes('authwall') || html.length < 2000) {
    return null;
  }

  const posts = [];
  const jsonLdMatches = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of jsonLdMatches) {
    try {
      const parsed = JSON.parse(m[1]);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      for (const entry of list) {
        if (entry['@type'] === 'SocialMediaPosting' || entry.articleBody || entry.headline) {
          posts.push(
            normalizeLinkedInPost(
              {
                id: entry.url || entry['@id'],
                text: entry.articleBody || entry.description || entry.headline || '',
                imageUrl: Array.isArray(entry.image) ? entry.image[0]?.url || entry.image[0] : entry.image?.url || entry.image,
                publishedAt: entry.datePublished,
                postUrl: entry.url || PIERC_COMPANY_URL,
                authorName: entry.author?.name || 'PIERC',
              },
              posts.length
            )
          );
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  return posts.length ? dedupeAndSort(posts, limit) : null;
}

/**
 * 4. Optional LINKEDIN_POST_URLS env list (comma/newline separated public post URLs)
 */
export async function fetchFromConfiguredPostUrls(limit = DEFAULT_POST_LIMIT) {
  const raw = getEnvVar('LINKEDIN_POST_URLS');
  if (!raw || !raw.trim()) return null;

  const urls = raw
    .split(/[\n,]+/)
    .map((u) => u.trim())
    .filter((u) => u.includes('linkedin.com/'))
    .slice(0, limit);

  if (!urls.length) return null;

  const results = await Promise.allSettled(urls.map((u) => fetchLinkedInPostByUrl(u)));
  const posts = results.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value);
  return posts.length ? dedupeAndSort(posts, limit) : null;
}

export function readSyncedPostsFile() {
  for (const candidate of [PUBLIC_FEED_PATH, SRC_FEED_PATH]) {
    if (fs.existsSync(candidate)) {
      const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8'));
      const posts = Array.isArray(parsed.posts) ? parsed.posts : [];
      return {
        ...parsed,
        posts: dedupeAndSort(posts.map(normalizeLinkedInPost), DEFAULT_POST_LIMIT),
      };
    }
  }
  return {
    source: 'linkedin-synced',
    companyUrl: PIERC_COMPANY_URL,
    syncedAt: new Date().toISOString(),
    posts: [],
  };
}

export function writeSyncedPostsFiles(posts, source = 'linkedin-live') {
  const normalized = dedupeAndSort(posts.map(normalizeLinkedInPost), DEFAULT_POST_LIMIT);
  const existing = readSyncedPostsFile();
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
    companyUrl: PIERC_COMPANY_URL,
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
    console.warn('[LinkedIn Pipeline] Read-only filesystem, could not write feed JSON:', err.message);
    persisted = 'client-only';
  }

  return { payload, changed, persisted };
}

export function mergeImportedPostIntoStore(post, source = 'linkedin-post-import') {
  return mergeMultipleImportedPostsIntoStore([post], source);
}

export function mergeMultipleImportedPostsIntoStore(posts = [], source = 'linkedin-post-import') {
  const existing = readSyncedPostsFile();
  const normalizedList = posts.map((p, idx) => normalizeLinkedInPost(p, idx));
  const incomingKeys = new Set(normalizedList.map((p) => extractActivityKey(p)));
  const merged = [
    ...normalizedList,
    ...(existing.posts || []).filter((p) => !incomingKeys.has(extractActivityKey(p))),
  ];
  return {
    imported: normalizedList[0] || null,
    importedCount: normalizedList.length,
    ...writeSyncedPostsFiles(merged, source),
  };
}

/**
 * Attempts all live LinkedIn sources in order and falls back to the synced JSON store.
 */
export async function fetchLiveLinkedInPosts({ limit = DEFAULT_POST_LIMIT, feedUrl } = {}) {
  const attempts = [
    { name: 'linkedin-official-api', fn: () => fetchFromOfficialLinkedInApi({ limit }) },
    { name: 'linkedin-feed-url', fn: () => fetchFromExternalFeedUrl(feedUrl, limit) },
    { name: 'linkedin-post-urls', fn: () => fetchFromConfiguredPostUrls(limit) },
    { name: 'linkedin-public-page', fn: () => fetchFromPublicCompanyPage(limit) },
  ];

  for (const attempt of attempts) {
    try {
      const posts = await attempt.fn();
      if (posts && posts.length > 0) {
        return {
          source: attempt.name,
          live: true,
          companyUrl: PIERC_COMPANY_URL,
          syncedAt: new Date().toISOString(),
          posts: posts.slice(0, limit),
        };
      }
    } catch (err) {
      console.warn(`[LinkedIn Pipeline] ${attempt.name} skipped:`, err.message);
    }
  }

  const cached = readSyncedPostsFile();
  return {
    source: cached.source || 'linkedin-synced',
    live: false,
    companyUrl: PIERC_COMPANY_URL,
    syncedAt: cached.syncedAt,
    posts: (cached.posts || []).slice(0, limit),
  };
}
