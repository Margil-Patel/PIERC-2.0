import {
  DEFAULT_POST_LIMIT,
  fetchLinkedInPostByUrl,
  fetchLiveLinkedInPosts,
  mergeImportedPostIntoStore,
  mergeMultipleImportedPostsIntoStore,
  writeSyncedPostsFiles,
} from '../lib/linkedinFeed.js';
import { verifySessionToken } from '../lib/adminAuth.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const parsedLimit = parseInt(req.query?.limit, 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 12) : DEFAULT_POST_LIMIT;

    try {
      const result = await fetchLiveLinkedInPosts({ limit });
      if (result.live && result.posts.length > 0) {
        writeSyncedPostsFiles(result.posts, result.source);
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      return res.status(200).json(result);
    } catch (error) {
      console.error('[/api/linkedin-posts GET] Unexpected error:', error);
      return res.status(500).json({ error: 'Failed to load PIERC LinkedIn posts' });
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
      if (body.action === 'import-url' && (body.postUrl || Array.isArray(body.postUrls))) {
        const rawList = Array.isArray(body.postUrls)
          ? body.postUrls
          : String(body.postUrl || '')
              .split(/[\n,]+/)
              .map((u) => u.trim())
              .filter(Boolean);

        if (!rawList.length) {
          return res.status(400).json({ error: 'Provide at least one LinkedIn post URL.' });
        }

        const settled = await Promise.allSettled(rawList.slice(0, 6).map((u) => fetchLinkedInPostByUrl(u)));
        const succeeded = settled.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value);
        const failed = settled.filter((r) => r.status === 'rejected').map((r) => r.reason?.message || 'Fetch failed');

        if (!succeeded.length) {
          return res.status(400).json({ error: failed[0] || 'Failed to extract post content from those URLs.' });
        }

        const result =
          succeeded.length === 1
            ? mergeImportedPostIntoStore(succeeded[0], 'linkedin-post-import')
            : mergeMultipleImportedPostsIntoStore(succeeded, 'linkedin-post-import');

        return res.status(200).json({
          ok: true,
          live: true,
          persisted: result.persisted,
          imported: result.imported,
          importedCount: succeeded.length,
          failedCount: failed.length,
          warnings: failed,
          ...result.payload,
        });
      }

      if (body.feedUrl && /^https?:\/\/(?:www\.)?linkedin\.com\//i.test(String(body.feedUrl).trim())) {
        return res.status(400).json({
          error:
            'LinkedIn company/post URLs cannot be used as an Automated Feed URL (LinkedIn returns HTTP 403 to direct automated fetches). Use an RSS.app XML/JSON, SociableKIT, Juicer, or Curator URL — or paste individual post URLs into "Import Latest Post by LinkedIn Post URL" above.',
        });
      }

      const result = await fetchLiveLinkedInPosts({
        limit: DEFAULT_POST_LIMIT,
        feedUrl: body.feedUrl,
      });

      if (result.live && result.posts.length > 0) {
        const { payload, changed, persisted } = writeSyncedPostsFiles(result.posts, result.source);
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
          'No live feed URL or API token returned new posts (LinkedIn blocks direct unauthenticated company-page scraping with HTTP 403). Import the new post via its LinkedIn post URL above, or configure LINKEDIN_FEED_URL / LINKEDIN_ACCESS_TOKEN.',
        ...result,
      });
    } catch (error) {
      return res.status(400).json({ error: error.message || 'Failed to sync LinkedIn post' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method Not Allowed' });
}
