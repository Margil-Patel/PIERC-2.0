import {
  DEFAULT_POST_LIMIT,
  cacheInstagramMediaLocally,
  fetchLiveInstagramPosts,
  writeSyncedInstagramFiles,
} from '../lib/instagramFeed.js';
import { verifySessionToken } from '../lib/adminAuth.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const parsedLimit = parseInt(req.query?.limit, 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 12) : DEFAULT_POST_LIMIT;

    try {
      const result = await fetchLiveInstagramPosts({ limit });
      if (result.live && result.posts.length > 0) {
        writeSyncedInstagramFiles(result.posts, result.source);
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      return res.status(200).json(result);
    } catch (error) {
      console.error('[/api/instagram-posts GET] Unexpected error:', error);
      return res.status(500).json({ error: 'Failed to load PIERC Instagram posts' });
    }
  }

  if (req.method === 'POST') {
    const authHeader = req.headers?.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const session = verifySessionToken(token);
    if (!session) {
      return res.status(401).json({ error: 'Unauthorized admin session' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

    try {
      if (body.feedUrl && /^https?:\/\/(?:www\.)?instagram\.com\//i.test(String(body.feedUrl).trim())) {
        return res.status(400).json({
          error:
            'Instagram profile/post URLs cannot act as an Automated Feed URL directly. Use an RSS/JSON feed URL or configure INSTAGRAM_ACCESS_TOKEN + INSTAGRAM_IG_USER_ID.',
        });
      }

      const result = await fetchLiveInstagramPosts({
        limit: DEFAULT_POST_LIMIT,
        feedUrl: body.feedUrl,
      });

      if (result.live && result.posts.length > 0) {
        const cached = await cacheInstagramMediaLocally(result.posts);
        const { payload, changed, persisted } = writeSyncedInstagramFiles(cached, result.source);
        return res.status(200).json({
          ok: true,
          live: true,
          changed,
          persisted,
          ...payload,
        });
      }

      return res.status(200).json({
        ok: true,
        live: false,
        changed: false,
        message:
          'No live Instagram API token or RSS/JSON feed URL is configured yet. Use Daily PIERC Instagram Sync (Chrome) or "+ Add Pinned Post" below.',
        ...result,
      });
    } catch (error) {
      return res.status(400).json({ error: error.message || 'Failed to sync Instagram posts' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method Not Allowed' });
}
