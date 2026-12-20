import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ENV_PATH = path.resolve(__dirname, '../.env');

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

const RUNTIME_SECRET = crypto.randomBytes(32).toString('hex');

function getConfig() {
  const dotEnv = readDotEnv();
  return {
    adminEmail:
      process.env.ADMIN_EMAIL ||
      process.env.VITE_ADMIN_EMAIL ||
      dotEnv.ADMIN_EMAIL ||
      dotEnv.VITE_ADMIN_EMAIL ||
      'admin@pierc.org',
    adminPassword:
      process.env.ADMIN_PASSWORD ||
      process.env.VITE_ADMIN_PASSWORD ||
      dotEnv.ADMIN_PASSWORD ||
      dotEnv.VITE_ADMIN_PASSWORD ||
      '',
    sessionSecret:
      process.env.ADMIN_SESSION_SECRET ||
      dotEnv.ADMIN_SESSION_SECRET ||
      RUNTIME_SECRET,
  };
}

export function verifyCredentials(email = '', password = '') {
  const { adminEmail, adminPassword } = getConfig();
  if (!adminPassword) return false;
  return (
    String(email).trim().toLowerCase() === String(adminEmail).trim().toLowerCase() &&
    String(password) === String(adminPassword)
  );
}

export function createSessionToken(email) {
  const { sessionSecret } = getConfig();
  const payload = Buffer.from(
    JSON.stringify({
      email,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token = '') {
  if (!token || !token.includes('.')) return null;
  const { sessionSecret } = getConfig();
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}
