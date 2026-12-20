import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { verifySessionToken } from '../lib/adminAuth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APPLICATIONS_PATH = path.resolve(__dirname, '../public/data/applications.json');

function readApplicationsFile() {
  try {
    if (!fs.existsSync(APPLICATIONS_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(APPLICATIONS_PATH, 'utf8'));
    return Array.isArray(parsed) ? parsed : Array.isArray(parsed?.applications) ? parsed.applications : [];
  } catch {
    return [];
  }
}

function writeApplicationsFile(list) {
  fs.mkdirSync(path.dirname(APPLICATIONS_PATH), { recursive: true });
  fs.writeFileSync(APPLICATIONS_PATH, JSON.stringify({ updatedAt: new Date().toISOString(), applications: list }, null, 2) + '\n', 'utf8');
}

function escapeCsvCell(val) {
  const str = String(val ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

function toCsv(rows) {
  const headers = [
    'Tracking ID',
    'Submitted At',
    'Type',
    'Status',
    'Candidate Name',
    'Startup / Topic',
    'Program / Track',
    'Sector / Domain',
    'Stage / Date',
    'Funding / Slot',
    'IP / Patent',
    'Affiliation',
    'Email',
    'Phone',
    'Pitch / Notes',
    'Deck / LinkedIn URL',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.trackingId,
        r.submittedAt,
        r.applicationType,
        r.status,
        r.candidateName,
        r.startupOrTopic,
        r.programOrTrack,
        r.sector,
        r.stage,
        r.fundingNeeded,
        r.hasPatent,
        r.affiliation,
        r.email,
        r.phone,
        r.pitchOrNotes,
        r.deckOrLinkedin,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const candidateName = String(body.candidateName || body.founderName || body.name || '').trim();
    const email = String(body.email || '').trim();

    if (!candidateName || !email) {
      return res.status(400).json({ error: 'Candidate name and email are required.' });
    }

    const record = {
      id: body.id || `app-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      trackingId: body.trackingId || `PIERC-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      submittedAt: body.submittedAt || new Date().toISOString(),
      applicationType: body.applicationType || 'Incubation / Cohort',
      status: body.status || 'New',
      candidateName,
      startupOrTopic: String(body.startupOrTopic || body.startupName || body.projectTitle || body.expertise || '').trim(),
      programOrTrack: String(body.programOrTrack || body.program || body.role || body.bay || '').trim(),
      sector: String(body.sector || body.expertise || body.bay || '').trim(),
      stage: String(body.stage || body.dateSlot || body.experienceYears || '').trim(),
      fundingNeeded: String(body.fundingNeeded || body.timeSlot || body.investmentInterest || '').trim(),
      hasPatent: String(body.hasPatent || '').trim(),
      affiliation: String(body.affiliation || '').trim(),
      email,
      phone: String(body.phone || '').trim(),
      pitchOrNotes: String(body.pitchOrNotes || body.pitchSummary || body.notes || '').trim(),
      deckOrLinkedin: String(body.deckOrLinkedin || body.deckLink || body.linkedin || '').trim(),
    };

    try {
      const current = readApplicationsFile();
      const next = [record, ...current];
      writeApplicationsFile(next);
      return res.status(201).json({ ok: true, persisted: 'server', application: record });
    } catch (err) {
      console.warn('[/api/applications POST] Filesystem read-only:', err.message);
      return res.status(201).json({ ok: true, persisted: 'client-only', application: record });
    }
  }

  // Protected admin endpoints (GET, PATCH, DELETE)
  const authHeader = req.headers?.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized admin session' });
  }

  if (req.method === 'GET') {
    const applications = readApplicationsFile();
    const isCsv =
      req.query?.format === 'csv' ||
      (req.url && req.url.includes('format=csv'));

    if (isCsv) {
      const csv = toCsv(applications);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="pierc-applications.csv"');
      return res.status(200).send ? res.status(200).send(csv) : res.end(csv);
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ applications });
  }

  if (req.method === 'PATCH') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const { id, status } = body;
    if (!id || !status) {
      return res.status(400).json({ error: 'Application id and status are required.' });
    }
    try {
      const current = readApplicationsFile();
      const next = current.map((item) => (item.id === id ? { ...item, status } : item));
      writeApplicationsFile(next);
      return res.status(200).json({ ok: true, applications: next });
    } catch {
      return res.status(200).json({ ok: true, persisted: 'client-only' });
    }
  }

  if (req.method === 'DELETE') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const id = body.id || req.query?.id;
    if (!id) {
      return res.status(400).json({ error: 'Application id is required.' });
    }
    try {
      const current = readApplicationsFile();
      const next = current.filter((item) => item.id !== id);
      writeApplicationsFile(next);
      return res.status(200).json({ ok: true, applications: next });
    } catch {
      return res.status(200).json({ ok: true, persisted: 'client-only' });
    }
  }

  res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
  return res.status(405).json({ error: 'Method Not Allowed' });
}
