import React, { useState } from 'react';
import { Download, Lock, ShieldCheck } from 'lucide-react';
import {
  computeMonthlyStats,
  computeOverallStats,
  formatMinutesToHours,
  type DailyRecord,
} from '../../shared/discipline.ts';
import { setupPasscode } from '../storage.ts';

interface ProgressAndReportsProps {
  now: Date;
  records: Record<string, DailyRecord>;
  mode: 'server' | 'local-demo';
  authConfigured: boolean;
  onAuthChanged: () => void;
}

export const ProgressAndReports: React.FC<ProgressAndReportsProps> = ({
  now,
  records,
  mode,
  authConfigured,
  onAuthChanged,
}) => {
  const stats = computeOverallStats(now, records);
  const monthly = computeMonthlyStats(now, records);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authStatusMsg, setAuthStatusMsg] = useState<string | null>(null);

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      timezone: 'Asia/Kolkata',
      campaign: { start: '2026-12-25', end: '2027-12-25' },
      stats,
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `discipline-year-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    const headers = [
      'Date',
      'SubmittedAt',
      'ScreenTimeMinutes',
      'WokeUpAt4AM',
      'MorningRoutine',
      'PhysicalExercise',
      'Study1',
      'Study2',
      'Study3',
      'PranayamaNaamJap',
      'Brahmacharya',
      'ScreenTimeBelow4H',
      'FollowedTimetable',
      'MorningWalkOptional',
      'StudyTopics',
    ];
    const rows = Object.values(records)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => [
        r.date,
        r.submittedAt,
        String(r.screenTimeMinutes),
        String(r.checklist.wokeUpAt4AM),
        String(r.checklist.morningRoutine),
        String(r.checklist.physicalExercise),
        String(r.checklist.studySession1),
        String(r.checklist.studySession2),
        String(r.checklist.studySession3),
        String(r.checklist.pranayamaNaamJap),
        String(r.checklist.brahmacharyaRules),
        String(r.checklist.screenTimeBelow4Hours),
        String(r.checklist.followedTimetable),
        String(r.checklist.morningWalk),
        `"${(r.studyTopics || '').replace(/"/g, '""')}"`,
      ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `discipline-year-records-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSetupPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthStatusMsg(null);
    try {
      await setupPasscode(passcodeInput);
      setPasscodeInput('');
      setAuthStatusMsg('Passcode configured and active.');
      onAuthChanged();
    } catch (err) {
      setAuthStatusMsg(err instanceof Error ? err.message : 'Failed to configure passcode.');
    }
  };

  return (
    <>
      <section id="progress" aria-labelledby="progress-heading">
        <div className="section-heading-row">
          <div>
            <h2 id="progress-heading" className="section-title">
              PROGRESS &amp; STREAK COUNTER
            </h2>
            <p className="section-subtitle">
              A streak day counts only when all 10 required daily commitments are completed.
              Optional activities never reduce your score.
            </p>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Current Streak</span>
            <span className="stat-value green">{stats.currentStreak}d</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Longest Streak</span>
            <span className="stat-value">{stats.longestStreak}d</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Total Completed Days</span>
            <span className="stat-value green">{stats.totalCompletedDays}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Total Missed Days</span>
            <span className="stat-value red">{stats.totalMissedDays}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Overall Completion</span>
            <span className="stat-value">{stats.overallCompletionPercentage}%</span>
          </div>
        </div>
      </section>

      <section id="monthly-reports" aria-labelledby="monthly-heading">
        <div className="section-heading-row">
          <div>
            <h2 id="monthly-heading" className="section-title">
              MONTHLY PERFORMANCE REPORTS
            </h2>
            <p className="section-subtitle">
              Month-by-month consistency across study, exercise, screen time, and Brahmacharya.
            </p>
          </div>
        </div>

        <div className="surface-card" style={{ marginBottom: '16px' }}>
          <div className="card-kicker">
            <span>ANNUAL COMPLETION OVERVIEW (DEC 2026 – DEC 2027)</span>
          </div>
          <svg
            viewBox="0 0 650 130"
            style={{ width: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label="Monthly completion percentage chart"
          >
            {monthly.map((m, idx) => {
              const x = idx * 50 + 8;
              const barHeight = Math.max(4, Math.round((m.completionPercentage / 100) * 80));
              const y = 92 - barHeight;
              return (
                <g key={m.monthKey}>
                  <rect
                    x={x}
                    y={12}
                    width={34}
                    height={80}
                    rx={4}
                    fill="rgba(255,255,255,0.05)"
                  />
                  <rect
                    x={x}
                    y={y}
                    width={34}
                    height={barHeight}
                    rx={4}
                    fill={m.completionPercentage > 0 ? '#22c55e' : 'rgba(255,255,255,0.12)'}
                  />
                  <text
                    x={x + 17}
                    y={112}
                    textAnchor="middle"
                    fill="#9ca3af"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {m.label.slice(0, 3)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="monthly-grid">
          {monthly.map((m) => (
            <div key={m.monthKey} className="month-card">
              <div className="month-card-head">
                <div className="month-card-title">{m.label}</div>
                <div className="month-card-pct">{m.completionPercentage}%</div>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.min(100, m.completionPercentage)}%` }}
                />
              </div>

              <div className="month-metrics">
                <div className="month-metric-row">
                  <span>Completed Days</span>
                  <span className="month-metric-val">{m.completedDays}</span>
                </div>
                <div className="month-metric-row">
                  <span>Missed Days</span>
                  <span className="month-metric-val">{m.missedDays}</span>
                </div>
                <div className="month-metric-row">
                  <span>Study Consistency</span>
                  <span className="month-metric-val">{m.studyConsistency}%</span>
                </div>
                <div className="month-metric-row">
                  <span>Avg Screen Time</span>
                  <span className="month-metric-val">
                    {m.avgMobileScreenTimeMinutes !== null
                      ? formatMinutesToHours(m.avgMobileScreenTimeMinutes)
                      : '—'}
                  </span>
                </div>
                <div className="month-metric-row">
                  <span>Brahmacharya</span>
                  <span className="month-metric-val">{m.brahmacharyaCompliance}%</span>
                </div>
                <div className="month-metric-row">
                  <span>Exercise Consistency</span>
                  <span className="month-metric-val">{m.exerciseConsistency}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="backup-security" aria-labelledby="backup-heading">
        <div className="section-heading-row">
          <div>
            <h2 id="backup-heading" className="section-title">
              DATA BACKUP &amp; ACCESS CONTROL
            </h2>
            <p className="section-subtitle">
              Export your permanent discipline logs or configure server-side passcode protection.
            </p>
          </div>
        </div>

        <div className="info-grid-2">
          <div className="surface-card">
            <div className="card-kicker">
              <Download size={14} />
              <span>BACKUP &amp; EXPORT</span>
            </div>
            <h3 className="card-title">Download Permanent Records</h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Records persist across browser refreshes, restarts, and device reboots via{' '}
              {mode === 'server' ? 'SQLite + IndexedDB' : 'IndexedDB (Local/Demo Mode)'}.
            </p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button type="button" className="btn" onClick={handleExportJSON}>
                <Download size={15} />
                <span>Export JSON Backup</span>
              </button>
              <button type="button" className="btn" onClick={handleExportCSV}>
                <Download size={15} />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="surface-card">
            <div className="card-kicker">
              {authConfigured ? <ShieldCheck size={14} color="#22c55e" /> : <Lock size={14} />}
              <span>ACCESS CONTROL</span>
            </div>
            <h3 className="card-title">
              {mode === 'local-demo'
                ? 'Server Backend Not Connected'
                : authConfigured
                  ? 'Passcode Protection Active'
                  : 'Configure Personal Passcode'}
            </h3>
            {mode === 'local-demo' ? (
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#fde68a' }}>
                Running in Local / Demo Mode. Time restrictions use the client clock and are not
                tamper-proof. Start the Node.js backend server for trusted server-side IST
                validation and authentication.
              </p>
            ) : authConfigured ? (
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Your backend database and API endpoints are protected by your personal passcode and
                HMAC-signed session token.
              </p>
            ) : (
              <form onSubmit={handleSetupPasscode} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  type="password"
                  className="text-input"
                  style={{ flex: '1 1 160px' }}
                  placeholder="Set passcode (min 4 chars)"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  minLength={4}
                  required
                />
                <button type="submit" className="btn btn-primary">
                  Enable Lock
                </button>
              </form>
            )}
            {authStatusMsg && (
              <p style={{ margin: '10px 0 0', fontSize: '0.82rem', color: '#86efac' }}>
                {authStatusMsg}
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
};
