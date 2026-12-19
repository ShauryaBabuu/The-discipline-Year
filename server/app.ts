import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  getISTDateTimeParts,
  getSubmissionEligibility,
  isDateInCampaign,
  type DailyChecklist,
  type DailyRecord,
} from '../shared/discipline.ts';

export interface ServerOptions {
  dbPath: string;
  nowProvider?: () => Date;
  staticDir?: string;
  sessionSecret?: string;
}

interface AuthRow {
  passcode_hash: string;
  salt: string;
}

interface RecordRow {
  date: string;
  payload: string;
  submitted_at: string;
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function signToken(secret: string, issuedAt: number): string {
  const payload = Buffer.from(JSON.stringify({ iat: issuedAt })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined, secret: string): boolean {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function sendJson(res: http.ServerResponse, status: number, data: unknown): void {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 1024 * 1024) {
      throw new HttpError(413, 'Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'Invalid JSON body');
  }
}

function getRecordsMap(db: DatabaseSync): Record<string, DailyRecord> {
  const rows = db.prepare('SELECT date, payload, submitted_at FROM daily_records ORDER BY date ASC').all() as unknown as RecordRow[];
  const map: Record<string, DailyRecord> = {};
  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.payload) as DailyRecord;
      map[row.date] = {
        ...parsed,
        date: row.date,
        submitted: true,
        submittedAt: row.submitted_at,
      };
    } catch {
      // Ignore malformed row
    }
  }
  return map;
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
  };
  return types[ext] ?? 'application/octet-stream';
}

export function createDisciplineServer(options: ServerOptions): {
  server: http.Server;
  db: DatabaseSync;
} {
  const dbDir = path.dirname(options.dbPath);
  if (options.dbPath !== ':memory:' && !fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const db = new DatabaseSync(options.dbPath);
  if (options.dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_records (
      date TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      submitted_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS auth_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      passcode_hash TEXT NOT NULL,
      salt TEXT NOT NULL
    );
  `);

  const loginAttempts = new Map<string, { count: number; resetAt: number }>();
  const LOGIN_WINDOW_MS = 15 * 60 * 1000;
  const MAX_LOGIN_ATTEMPTS = 10;

  const nowProvider = options.nowProvider ?? (() => new Date());
  const sessionSecret = options.sessionSecret ?? crypto.randomBytes(32).toString('hex');

  const isAuthConfigured = (): boolean => {
    const row = db.prepare('SELECT passcode_hash, salt FROM auth_config WHERE id = 1').get() as AuthRow | undefined;
    return Boolean(row);
  };

  const isAuthorized = (req: http.IncomingMessage): boolean => {
    if (!isAuthConfigured()) return true;
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    return verifyToken(token, sessionSecret);
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const pathname = url.pathname;
    const method = req.method ?? 'GET';

    try {
      if (pathname === '/api/health' && method === 'GET') {
        const now = nowProvider();
        return sendJson(res, 200, {
          ok: true,
          mode: 'server',
          serverTimeUTC: now.toISOString(),
          ist: getISTDateTimeParts(now),
        });
      }

      if (pathname === '/api/auth/status' && method === 'GET') {
        return sendJson(res, 200, {
          authConfigured: isAuthConfigured(),
          authenticated: isAuthorized(req),
        });
      }

      if (pathname === '/api/auth/setup' && method === 'POST') {
        if (isAuthConfigured()) {
          return sendJson(res, 409, { error: 'Passcode is already configured.' });
        }
        const body = (await readJsonBody(req)) as { passcode?: string };
        const passcode = String(body.passcode ?? '').trim();
        if (passcode.length < 4) {
          return sendJson(res, 400, { error: 'Passcode must be at least 4 characters.' });
        }
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = hashPasscode(passcode, salt);
        db.prepare('INSERT INTO auth_config (id, passcode_hash, salt) VALUES (1, ?, ?)').run(hash, salt);
        const token = signToken(sessionSecret, Date.now());
        return sendJson(res, 201, { ok: true, token });
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        const clientIp =
          (typeof req.headers['x-forwarded-for'] === 'string'
            ? req.headers['x-forwarded-for'].split(',')[0].trim()
            : req.socket.remoteAddress) || 'unknown';
        const nowMs = Date.now();
        const entry = loginAttempts.get(clientIp);
        if (entry && entry.resetAt > nowMs && entry.count >= MAX_LOGIN_ATTEMPTS) {
          return sendJson(res, 429, { error: 'Too many login attempts. Try again later.' });
        }

        const row = db.prepare('SELECT passcode_hash, salt FROM auth_config WHERE id = 1').get() as AuthRow | undefined;
        if (!row) {
          return sendJson(res, 400, { error: 'Passcode is not configured.' });
        }
        const body = (await readJsonBody(req)) as { passcode?: string };
        const passcode = String(body.passcode ?? '').trim();
        const attempt = hashPasscode(passcode, row.salt);
        const a = Buffer.from(attempt, 'hex');
        const b = Buffer.from(row.passcode_hash, 'hex');
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          const next = !entry || entry.resetAt <= nowMs
            ? { count: 1, resetAt: nowMs + LOGIN_WINDOW_MS }
            : { count: entry.count + 1, resetAt: entry.resetAt };
          loginAttempts.set(clientIp, next);
          return sendJson(res, 401, { error: 'Invalid passcode.' });
        }
        loginAttempts.delete(clientIp);
        const token = signToken(sessionSecret, Date.now());
        return sendJson(res, 200, { ok: true, token });
      }

      if (pathname === '/api/state' && method === 'GET') {
        const now = nowProvider();
        const ist = getISTDateTimeParts(now);
        const authConfigured = isAuthConfigured();
        const authenticated = isAuthorized(req);

        if (authConfigured && !authenticated) {
          return sendJson(res, 200, {
            mode: 'server',
            authConfigured,
            authenticated: false,
            serverTimeUTC: now.toISOString(),
            ist,
            records: {},
          });
        }

        const records = getRecordsMap(db);
        const eligibility = getSubmissionEligibility(now, records);
        return sendJson(res, 200, {
          mode: 'server',
          authConfigured,
          authenticated: true,
          serverTimeUTC: now.toISOString(),
          ist,
          eligibility,
          records,
        });
      }

      if (pathname.startsWith('/api/records/') && method === 'POST') {
        if (!isAuthorized(req)) {
          return sendJson(res, 401, { error: 'Authentication required.' });
        }

        const dateStr = pathname.slice('/api/records/'.length).trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !isDateInCampaign(dateStr)) {
          return sendJson(res, 400, { error: 'Date is outside The Discipline Year period (2026-12-25 to 2027-12-25).' });
        }

        const existing = db.prepare('SELECT date FROM daily_records WHERE date = ?').get(dateStr);
        if (existing) {
          return sendJson(res, 409, { error: 'This Daily Record has already been submitted and is permanently read-only.' });
        }

        const now = nowProvider();
        const records = getRecordsMap(db);
        const eligibility = getSubmissionEligibility(now, records);

        if (!eligibility.isWindowOpen) {
          return sendJson(res, 403, {
            error: `Submission window is closed. ${eligibility.reason}`,
          });
        }

        if (eligibility.eligibleDate !== dateStr) {
          return sendJson(res, 403, {
            error: `Only yesterday's record (${eligibility.yesterdayIST}) can be submitted during the 04:00–05:00 AM IST window.`,
          });
        }

        const body = (await readJsonBody(req)) as Partial<DailyRecord>;
        if (!body || typeof body.checklist !== 'object' || body.checklist === null) {
          return sendJson(res, 400, { error: 'Checklist payload is required.' });
        }

        const screenTimeMinutes = Number(body.screenTimeMinutes);
        if (!Number.isFinite(screenTimeMinutes) || screenTimeMinutes < 0 || screenTimeMinutes > 1440) {
          return sendJson(res, 400, { error: 'Actual Mobile Screen Time must be between 0 and 1440 minutes.' });
        }

        const checklist: DailyChecklist = {
          wokeUpAt4AM: Boolean(body.checklist.wokeUpAt4AM),
          morningRoutine: Boolean(body.checklist.morningRoutine),
          physicalExercise: Boolean(body.checklist.physicalExercise),
          studySession1: Boolean(body.checklist.studySession1),
          studySession2: Boolean(body.checklist.studySession2),
          studySession3: Boolean(body.checklist.studySession3),
          pranayamaNaamJap: Boolean(body.checklist.pranayamaNaamJap),
          brahmacharyaRules: Boolean(body.checklist.brahmacharyaRules),
          screenTimeBelow4Hours: Boolean(body.checklist.screenTimeBelow4Hours) && screenTimeMinutes < 240,
          followedTimetable: Boolean(body.checklist.followedTimetable),
          morningWalk: Boolean(body.checklist.morningWalk),
        };

        const submittedAt = now.toISOString();
        const record: DailyRecord = {
          date: dateStr,
          checklist,
          screenTimeMinutes: Math.round(screenTimeMinutes),
          studyTopics: String(body.studyTopics ?? '').slice(0, 4000),
          dailyReflection: String(body.dailyReflection ?? '').slice(0, 4000),
          whatWentWrong: String(body.whatWentWrong ?? '').slice(0, 4000),
          whatToImprove: String(body.whatToImprove ?? '').slice(0, 4000),
          submitted: true,
          submittedAt,
        };

        db.prepare('INSERT INTO daily_records (date, payload, submitted_at) VALUES (?, ?, ?)').run(
          dateStr,
          JSON.stringify(record),
          submittedAt
        );

        return sendJson(res, 201, { ok: true, record });
      }

      if (pathname === '/api/export' && method === 'GET') {
        if (!isAuthorized(req)) {
          return sendJson(res, 401, { error: 'Authentication required.' });
        }
        const now = nowProvider();
        const records = getRecordsMap(db);
        return sendJson(res, 200, {
          exportedAt: now.toISOString(),
          timezone: 'Asia/Kolkata',
          campaign: { start: '2026-12-25', end: '2027-12-25' },
          records,
        });
      }

      // Serve static files if staticDir is configured
      if (options.staticDir && fs.existsSync(options.staticDir)) {
        const safePath = pathname === '/' ? '/index.html' : pathname;
        const candidate = path.join(options.staticDir, safePath);
        if (candidate.startsWith(options.staticDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const content = fs.readFileSync(candidate);
          res.writeHead(200, { 'Content-Type': getMimeType(candidate) });
          res.end(content);
          return;
        }
        const fallback = path.join(options.staticDir, 'index.html');
        if (fs.existsSync(fallback)) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(fs.readFileSync(fallback));
          return;
        }
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      if (err instanceof HttpError) {
        return sendJson(res, err.status, { error: err.message });
      }
      const message = err instanceof Error ? err.message : 'Internal server error';
      sendJson(res, 500, { error: message });
    }
  });

  return { server, db };
}
