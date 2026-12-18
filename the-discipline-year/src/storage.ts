import {
  getISTDateTimeParts,
  getSubmissionEligibility,
  isDateInCampaign,
  type DailyRecord,
  type ISTParts,
  type SubmissionEligibility,
} from '../shared/discipline.ts';

const DB_NAME = 'the_discipline_year_db';
const DB_VERSION = 1;
const STORE_RECORDS = 'daily_records';
const TOKEN_KEY = 'discipline_year_auth_token';

function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        db.createObjectStore(STORE_RECORDS, { keyPath: 'date' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGetAllRecords(): Promise<Record<string, DailyRecord>> {
  const db = await openIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_RECORDS, 'readonly');
    const store = tx.objectStore(STORE_RECORDS);
    const req = store.getAll();
    req.onsuccess = () => {
      const map: Record<string, DailyRecord> = {};
      for (const rec of req.result as DailyRecord[]) {
        if (rec?.date) {
          map[rec.date] = rec;
        }
      }
      resolve(map);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function idbSaveRecord(record: DailyRecord): Promise<void> {
  const db = await openIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_RECORDS, 'readwrite');
    const store = tx.objectStore(STORE_RECORDS);
    store.put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbSyncRecords(records: Record<string, DailyRecord>): Promise<void> {
  const db = await openIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_RECORDS, 'readwrite');
    const store = tx.objectStore(STORE_RECORDS);
    for (const rec of Object.values(records)) {
      store.put(rec);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export interface AppStatePayload {
  mode: 'server' | 'local-demo';
  authConfigured: boolean;
  authenticated: boolean;
  serverTimeUTC: string;
  clockOffsetMs: number;
  ist: ISTParts;
  eligibility: SubmissionEligibility;
  records: Record<string, DailyRecord>;
}

export async function fetchAppState(): Promise<AppStatePayload> {
  const token = getStoredToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch('/api/state', { headers, cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const serverMs = new Date(data.serverTimeUTC).getTime();
    const clockOffsetMs = serverMs - Date.now();
    const records: Record<string, DailyRecord> = data.records ?? {};
    if (data.authenticated) {
      await idbSyncRecords(records).catch(() => {});
    }
    const now = new Date(Date.now() + clockOffsetMs);
    return {
      mode: 'server',
      authConfigured: Boolean(data.authConfigured),
      authenticated: Boolean(data.authenticated),
      serverTimeUTC: data.serverTimeUTC,
      clockOffsetMs,
      ist: data.ist ?? getISTDateTimeParts(now),
      eligibility: data.eligibility ?? getSubmissionEligibility(now, records),
      records,
    };
  } catch {
    const records = await idbGetAllRecords().catch(() => ({} as Record<string, DailyRecord>));
    const now = new Date();
    return {
      mode: 'local-demo',
      authConfigured: false,
      authenticated: true,
      serverTimeUTC: now.toISOString(),
      clockOffsetMs: 0,
      ist: getISTDateTimeParts(now),
      eligibility: getSubmissionEligibility(now, records),
      records,
    };
  }
}

export async function submitDailyRecord(
  mode: 'server' | 'local-demo',
  dateStr: string,
  draft: Omit<DailyRecord, 'date' | 'submitted' | 'submittedAt'>
): Promise<DailyRecord> {
  if (mode === 'server') {
    const token = getStoredToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`/api/records/${dateStr}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(draft),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit daily record.');
    }
    const saved = data.record as DailyRecord;
    await idbSaveRecord(saved).catch(() => {});
    return saved;
  }

  // Local / Demo mode fallback (IndexedDB)
  if (!isDateInCampaign(dateStr)) {
    throw new Error('Date is outside The Discipline Year period.');
  }
  const existing = await idbGetAllRecords();
  if (existing[dateStr]?.submitted) {
    throw new Error('This Daily Record has already been submitted and is permanently read-only.');
  }
  const now = new Date();
  const eligibility = getSubmissionEligibility(now, existing);
  if (!eligibility.isWindowOpen || eligibility.eligibleDate !== dateStr) {
    throw new Error(`Submission blocked in Local Mode: ${eligibility.reason}`);
  }
  const record: DailyRecord = {
    date: dateStr,
    checklist: {
      ...draft.checklist,
      screenTimeBelow4Hours: draft.checklist.screenTimeBelow4Hours && draft.screenTimeMinutes < 240,
    },
    screenTimeMinutes: Math.round(draft.screenTimeMinutes),
    studyTopics: draft.studyTopics,
    dailyReflection: draft.dailyReflection,
    whatWentWrong: draft.whatWentWrong,
    whatToImprove: draft.whatToImprove,
    submitted: true,
    submittedAt: now.toISOString(),
  };
  await idbSaveRecord(record);
  return record;
}

export async function setupPasscode(passcode: string): Promise<string> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to configure passcode.');
  setStoredToken(data.token);
  return data.token;
}

export async function loginPasscode(passcode: string): Promise<string> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Invalid passcode.');
  setStoredToken(data.token);
  return data.token;
}
