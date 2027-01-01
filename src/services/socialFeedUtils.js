const DEFAULT_AVATAR = '/images/pierc-logo.jpg';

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

export function decodeEntities(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

export function parseBrowserRss(xmlText, defaultUrl) {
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
      text: decodeEntities(
        readTag('content:encoded') || readTag('description') || readTag('summary') || readTag('title')
      ),
      imageUrl: mediaAttr ? decodeEntities(mediaAttr) : null,
      publishedAt: readTag('pubDate') || readTag('published') || readTag('updated'),
      postUrl: decodeEntities(readTag('link') || linkAttr || defaultUrl),
    });
  }
  return items;
}

export function getSocialDedupeKey(post) {
  const candidates = [post?.id, post?.postUrl].filter(Boolean);
  for (const c of candidates) {
    const li = String(c).match(/(?:activity|ugcPost|share)[:/-](\d+)/i);
    if (li) return `li:${li[1]}`;
    const ig = String(c).match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|tv)\/([A-Za-z0-9_-]+)/i);
    if (ig) return `ig:${ig[1]}`;
  }
  return String(post?.id || post?.postUrl || post?.text || '').replace(/\/+$/, '').toLowerCase();
}

export function normalizeSocialPost(
  item,
  idx = 0,
  { defaultUrl, defaultAuthor = 'PIERC', defaultAvatar = DEFAULT_AVATAR } = {}
) {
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

  const rawText = item.text || item.caption || item.commentary || item.description || item.content || item.title || '';
  const text = decodeEntities(rawText).replace(/<[^>]*>?/gm, '').trim();

  const rawLink = item.postUrl || item.permalink || item.link || item.url || '';
  const postUrl =
    rawLink ||
    (item.id && String(item.id).startsWith('urn:li:')
      ? `https://www.linkedin.com/feed/update/${item.id}/`
      : defaultUrl);

  const rawTimestamp = item.publishedAt || item.timestamp || item.pubDate || item.date || item.created_time || '';
  const timestampMs = Date.parse(String(rawTimestamp));

  const rawAvatar = item.authorAvatar || '';
  const authorAvatar =
    rawAvatar && !rawAvatar.includes('lh3.googleusercontent.com') ? rawAvatar : defaultAvatar;

  const rawList = Array.isArray(item.imageUrls)
    ? item.imageUrls.map((u) => (typeof u === 'string' ? u : u?.url)).filter(Boolean)
    : [];
  const imageUrls = Array.from(new Set(imageUrl ? [imageUrl, ...rawList] : rawList));

  return {
    id: item.id || `post-${idx}`,
    authorName: item.authorName || item.author || defaultAuthor,
    authorAvatar,
    text,
    imageUrl: imageUrl || imageUrls[0] || null,
    imageUrls,
    videoUrl: item.videoUrl || item.video || null,
    mediaType: item.mediaType || null,
    publishedAt: formatRelativeDate(rawTimestamp),
    _timestampMs: Number.isNaN(timestampMs) ? 0 : timestampMs,
    postUrl,
    likes: Number.isFinite(Number(item.likes)) ? Number(item.likes) : 0,
    comments: Number.isFinite(Number(item.comments)) ? Number(item.comments) : 0,
  };
}

export function extractPostsArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  return payload.posts || payload.data || payload.items || payload.elements || [];
}

export function prepareSocialPosts(rawList, limit = 6, normalizer = (item, i) => normalizeSocialPost(item, i)) {
  const seen = new Set();
  const normalized = [];

  for (let i = 0; i < rawList.length; i++) {
    const post = normalizer(rawList[i], i);
    if (!post.text && !post.imageUrl && !post.videoUrl) continue;
    const key = getSocialDedupeKey(post);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    normalized.push(post);
  }

  return normalized.sort((a, b) => b._timestampMs - a._timestampMs).slice(0, limit);
}

export async function fetchFeedEndpoint(url, defaultUrl, options = {}) {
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

  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
    throw new Error(`Endpoint ${url} returned HTML SPA fallback`);
  }

  if (contentType.includes('xml') || trimmed.startsWith('<')) {
    return { posts: parseBrowserRss(rawBody, defaultUrl) };
  }

  return JSON.parse(rawBody);
}
