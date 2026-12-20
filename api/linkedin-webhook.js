import crypto from 'crypto';
import {
  fetchLinkedInPostByUrl,
  getEnvVar,
  mergeImportedPostIntoStore,
} from '../lib/linkedinFeed.js';
import { verifySessionToken } from '../lib/adminAuth.js';

function secretsMatch(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided));
  const b = Buffer.from(String(expected));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Webhook endpoint for Zapier / Make / n8n pushes.
 * Accepts POST JSON with either:
 *   - { postUrl } (fetches caption/media/timestamp from LinkedIn automatically)
 *   - { text, postUrl, imageUrl, publishedAt, authorName }
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const authHeader = req.headers?.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const providedSecret = req.headers?.['x-webhook-secret'] || body.secret || bearer;
  const configuredSecret = getEnvVar('LINKEDIN_WEBHOOK_SECRET');

  const authorized =
    (configuredSecret && secretsMatch(providedSecret, configuredSecret)) ||
    Boolean(bearer && verifySessionToken(bearer));

  if (!authorized) {
    return res.status(401).json({
      error: configuredSecret
        ? 'Invalid webhook secret.'
        : 'Set LINKEDIN_WEBHOOK_SECRET in .env or authenticate with an Admin session token.',
    });
  }

  try {
    const postUrl = String(body.postUrl || body.url || body.link || '').trim();
    const rawText = String(body.text || body.commentary || body.description || body.content || '').trim();

    let postToSave;
    if (postUrl && !rawText) {
      postToSave = await fetchLinkedInPostByUrl(postUrl);
    } else if (rawText || body.imageUrl) {
      postToSave = {
        id: body.id || postUrl || `webhook-${Date.now()}`,
        authorName: body.authorName || 'PIERC',
        text: rawText,
        imageUrl: body.imageUrl || body.media_url || body.thumbnail || null,
        publishedAt: body.publishedAt || body.date || new Date().toISOString(),
        postUrl: postUrl || 'https://www.linkedin.com/company/pierc-parul-university/',
        likes: body.likes ?? 0,
        comments: body.comments ?? 0,
      };
    } else {
      return res.status(400).json({ error: 'Provide either postUrl or text/imageUrl in webhook payload.' });
    }

    const { imported, payload, persisted } = mergeImportedPostIntoStore(postToSave, 'linkedin-webhook');
    return res.status(200).json({
      ok: true,
      live: true,
      persisted,
      imported,
      ...payload,
    });
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Webhook ingestion failed' });
  }
}
