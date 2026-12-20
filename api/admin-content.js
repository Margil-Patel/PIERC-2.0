import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { verifySessionToken } from '../lib/adminAuth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTENT_PATH = path.resolve(__dirname, '../public/data/site-content.json');

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      if (!fs.existsSync(CONTENT_PATH)) {
        return res.status(200).json({ exists: false, data: null });
      }
      const parsed = JSON.parse(fs.readFileSync(CONTENT_PATH, 'utf8'));
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ exists: true, data: parsed });
    } catch (error) {
      console.error('[/api/admin-content GET]', error);
      return res.status(500).json({ error: 'Failed to read site content' });
    }
  }

  if (req.method === 'PUT') {
    const authHeader = req.headers?.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const session = verifySessionToken(token);
    if (!session) {
      return res.status(401).json({ error: 'Unauthorized admin session' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Invalid site content payload' });
    }

    const payload = {
      ...body,
      updatedAt: new Date().toISOString(),
      updatedBy: session.email,
    };

    try {
      fs.mkdirSync(path.dirname(CONTENT_PATH), { recursive: true });
      fs.writeFileSync(CONTENT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
      return res.status(200).json({ ok: true, persisted: 'server', data: payload });
    } catch (error) {
      console.warn('[/api/admin-content PUT] Read-only filesystem, falling back to browser store:', error.message);
      return res.status(200).json({
        ok: true,
        persisted: 'client-only',
        data: payload,
        warning: 'Server filesystem is read-only; saved in browser storage.',
      });
    }
  }

  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'Method Not Allowed' });
}
