import { createSessionToken, verifyCredentials, verifySessionToken } from '../lib/adminAuth.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const authHeader = req.headers?.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const session = verifySessionToken(token);
    if (!session) {
      return res.status(401).json({ authenticated: false });
    }
    return res.status(200).json({ authenticated: true, email: session.email });
  }

  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const { email, password } = body;

    if (!verifyCredentials(email, password)) {
      return res.status(401).json({ error: 'Invalid admin email or password' });
    }

    const token = createSessionToken(String(email).trim());
    return res.status(200).json({
      authenticated: true,
      email: String(email).trim(),
      token,
    });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method Not Allowed' });
}
