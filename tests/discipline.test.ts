import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import {
  CAMPAIGN_END,
  CAMPAIGN_START,
  computeMonthlyStats,
  computeOverallStats,
  createEmptyChecklist,
  getAllCampaignDates,
  getDateStatus,
  getISTDateTimeParts,
  getSubmissionEligibility,
  type DailyChecklist,
  type DailyRecord,
} from '../shared/discipline.ts';
import { createDisciplineServer } from '../server/app.ts';

function istDate(year: number, month: number, day: number, hour: number, minute = 0, second = 0): Date {
  // IST is UTC+05:30
  const utcMs = Date.UTC(year, month - 1, day, hour - 5, minute - 30, second);
  return new Date(utcMs);
}

function makeCompletedChecklist(morningWalk = false): DailyChecklist {
  return {
    wokeUpAt4AM: true,
    morningRoutine: true,
    physicalExercise: true,
    studySession1: true,
    studySession2: true,
    studySession3: true,
    pranayamaNaamJap: true,
    brahmacharyaRules: true,
    screenTimeBelow4Hours: true,
    followedTimetable: true,
    morningWalk,
  };
}

function makeRecord(date: string, overrides?: Partial<DailyRecord>): DailyRecord {
  return {
    date,
    checklist: makeCompletedChecklist(false),
    screenTimeMinutes: 120,
    studyTopics: 'Mathematics & Physics',
    dailyReflection: 'Focused day.',
    whatWentWrong: 'Nothing major.',
    whatToImprove: 'Sleep 15 mins earlier.',
    submitted: true,
    submittedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('IST Time & Campaign Dates', () => {
  it('converts UTC to Asia/Kolkata accurately across midnight', () => {
    // 2026-12-25 22:30:00 UTC === 2026-12-26 04:00:00 IST
    const d = new Date('2026-12-25T22:30:00.000Z');
    const ist = getISTDateTimeParts(d);
    expect(ist.dateStr).toBe('2026-12-26');
    expect(ist.hour).toBe(4);
    expect(ist.minute).toBe(0);
    expect(ist.second).toBe(0);
  });

  it('covers 2026-12-25 to 2027-12-25 (366 days inclusive)', () => {
    const all = getAllCampaignDates();
    expect(all[0]).toBe(CAMPAIGN_START);
    expect(all[all.length - 1]).toBe(CAMPAIGN_END);
    expect(all.length).toBe(366);
  });
});

describe('Strict 04:00–05:00 AM IST Submission Window', () => {
  it('locks before 04:00 AM IST (03:59:59 IST)', () => {
    const now = istDate(2026, 12, 26, 3, 59, 59);
    const eligibility = getSubmissionEligibility(now, {});
    expect(eligibility.isWindowOpen).toBe(false);
    expect(eligibility.eligibleDate).toBeNull();
    expect(getDateStatus('2026-12-25', now, {})).toBe('future');
  });

  it('opens at exactly 04:00:00 AM IST for previous day only', () => {
    const now = istDate(2026, 12, 26, 4, 0, 0);
    const eligibility = getSubmissionEligibility(now, {});
    expect(eligibility.isWindowOpen).toBe(true);
    expect(eligibility.eligibleDate).toBe('2026-12-25');
    expect(getDateStatus('2026-12-25', now, {})).toBe('eligible');
    expect(getDateStatus('2026-12-26', now, {})).toBe('future');
    expect(getDateStatus('2026-12-27', now, {})).toBe('future');
  });

  it('locks at exactly 05:00:00 AM IST and marks unsubmitted yesterday as MISSED', () => {
    const now = istDate(2026, 12, 26, 5, 0, 0);
    const eligibility = getSubmissionEligibility(now, {});
    expect(eligibility.isWindowOpen).toBe(false);
    expect(eligibility.eligibleDate).toBeNull();
    expect(getDateStatus('2026-12-25', now, {})).toBe('missed');
  });
});

describe('Streak & Monthly Statistics', () => {
  it('counts streak only when all required items are done, ignoring optional morning walk', () => {
    const now = istDate(2026, 12, 29, 6, 0, 0);
    const records: Record<string, DailyRecord> = {
      '2026-12-25': makeRecord('2026-12-25', { checklist: makeCompletedChecklist(false) }),
      '2026-12-26': makeRecord('2026-12-26', { checklist: makeCompletedChecklist(true) }),
      '2026-12-27': makeRecord('2026-12-27', { checklist: makeCompletedChecklist(false) }),
      // 2026-12-28 missed (since now is 2026-12-29 06:00 IST)
    };

    const stats = computeOverallStats(now, records);
    expect(stats.totalCompletedDays).toBe(3);
    expect(stats.totalMissedDays).toBe(1);
    expect(stats.longestStreak).toBe(3);
    expect(stats.currentStreak).toBe(0);
    expect(stats.overallCompletionPercentage).toBe(75);
  });

  it('computes monthly metrics accurately', () => {
    const now = istDate(2026, 12, 28, 6, 0, 0);
    const incompleteExercise = createEmptyChecklist();
    Object.assign(incompleteExercise, makeCompletedChecklist(false), { physicalExercise: false });

    const records: Record<string, DailyRecord> = {
      '2026-12-25': makeRecord('2026-12-25', { screenTimeMinutes: 100 }),
      '2026-12-26': makeRecord('2026-12-26', {
        screenTimeMinutes: 140,
        checklist: incompleteExercise,
      }),
    };

    const monthly = computeMonthlyStats(now, records);
    const dec2026 = monthly[0];
    expect(dec2026.monthKey).toBe('2026-12');
    expect(dec2026.submittedDays).toBe(2);
    expect(dec2026.completedDays).toBe(1);
    expect(dec2026.missedDays).toBe(1);
    expect(dec2026.avgMobileScreenTimeMinutes).toBe(120);
    expect(dec2026.studyConsistency).toBe(66.7);
    expect(dec2026.exerciseConsistency).toBe(33.3);
    expect(dec2026.brahmacharyaCompliance).toBe(66.7);
  });
});

describe('Server API Validation, Locking & Persistence', () => {
  it('enforces 4-5 AM IST window, read-only locking, and SQLite persistence across restarts', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'discipline-test-'));
    const dbPath = path.join(tmpDir, 'test.sqlite');
    let mockNow = istDate(2026, 12, 26, 3, 55, 0);

    const { server: s1, db: db1 } = createDisciplineServer({
      dbPath,
      nowProvider: () => mockNow,
    });

    await new Promise<void>((resolve) => s1.listen(0, resolve));
    const port1 = (s1.address() as AddressInfo).port;
    const base1 = `http://127.0.0.1:${port1}`;

    // 1. Before 4 AM -> 403
    const earlyRes = await fetch(`${base1}/api/records/2026-12-25`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        checklist: makeCompletedChecklist(),
        screenTimeMinutes: 90,
      }),
    });
    expect(earlyRes.status).toBe(403);

    // 2. At 04:15 AM IST -> 201 Created
    mockNow = istDate(2026, 12, 26, 4, 15, 0);
    const okRes = await fetch(`${base1}/api/records/2026-12-25`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        checklist: makeCompletedChecklist(),
        screenTimeMinutes: 90,
        studyTopics: 'Algebra',
      }),
    });
    expect(okRes.status).toBe(201);

    // 3. Duplicate submission -> 409 Conflict (permanently read-only)
    const dupRes = await fetch(`${base1}/api/records/2026-12-25`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        checklist: makeCompletedChecklist(),
        screenTimeMinutes: 50,
      }),
    });
    expect(dupRes.status).toBe(409);

    // 4. Future date -> 403
    const futureRes = await fetch(`${base1}/api/records/2026-12-26`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        checklist: makeCompletedChecklist(),
        screenTimeMinutes: 50,
      }),
    });
    expect(futureRes.status).toBe(403);

    s1.close();
    db1.close();

    // 5. Restart server on same SQLite file & advance to 05:00 AM IST -> record persists
    mockNow = istDate(2026, 12, 26, 5, 0, 0);
    const { server: s2, db: db2 } = createDisciplineServer({
      dbPath,
      nowProvider: () => mockNow,
    });
    await new Promise<void>((resolve) => s2.listen(0, resolve));
    const port2 = (s2.address() as AddressInfo).port;
    const stateRes = await fetch(`http://127.0.0.1:${port2}/api/state`);
    const stateData = await stateRes.json();
    expect(stateData.records['2026-12-25']).toBeDefined();
    expect(stateData.records['2026-12-25'].submitted).toBe(true);
    expect(stateData.records['2026-12-25'].studyTopics).toBe('Algebra');

    s2.close();
    db2.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
