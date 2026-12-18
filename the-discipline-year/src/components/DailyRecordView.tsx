import React, { useState } from 'react';
import { ArrowLeft, Lock, CheckCircle2, XCircle, Clock } from 'lucide-react';
import {
  OPTIONAL_CHECKLIST_ITEMS,
  REQUIRED_CHECKLIST_ITEMS,
  addDays,
  createEmptyChecklist,
  formatMinutesToHours,
  formatReadableDate,
  getDateStatus,
  type DailyChecklist,
  type DailyRecord,
} from '../../shared/discipline.ts';

interface DailyRecordViewProps {
  dateStr: string;
  now: Date;
  record: DailyRecord | undefined;
  mode: 'server' | 'local-demo';
  onBack: () => void;
  onSubmit: (
    dateStr: string,
    draft: Omit<DailyRecord, 'date' | 'submitted' | 'submittedAt'>
  ) => Promise<void>;
}

export const DailyRecordView: React.FC<DailyRecordViewProps> = ({
  dateStr,
  now,
  record,
  mode,
  onBack,
  onSubmit,
}) => {
  const status = getDateStatus(dateStr, now, record ? { [dateStr]: record } : {});
  const windowDate = addDays(dateStr, 1);

  const [checklist, setChecklist] = useState<DailyChecklist>(() => createEmptyChecklist());
  const [hours, setHours] = useState<string>('0');
  const [minutes, setMinutes] = useState<string>('0');
  const [studyTopics, setStudyTopics] = useState<string>('');
  const [dailyReflection, setDailyReflection] = useState<string>('');
  const [whatWentWrong, setWhatWentWrong] = useState<string>('');
  const [whatToImprove, setWhatToImprove] = useState<string>('');
  const [showConfirm, setShowConfirm] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsedHours = Math.max(0, Math.min(24, Number.parseInt(hours || '0', 10) || 0));
  const parsedMinutes = Math.max(0, Math.min(59, Number.parseInt(minutes || '0', 10) || 0));
  const totalScreenMinutes = parsedHours * 60 + parsedMinutes;
  const screenTimeExceedsLimit = totalScreenMinutes >= 240;

  const toggleItem = (key: keyof DailyChecklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(dateStr, {
        checklist: {
          ...checklist,
          screenTimeBelow4Hours: checklist.screenTimeBelow4Hours && !screenTimeExceedsLimit,
        },
        screenTimeMinutes: totalScreenMinutes,
        studyTopics: studyTopics.trim(),
        dailyReflection: dailyReflection.trim(),
        whatWentWrong: whatWentWrong.trim(),
        whatToImprove: whatToImprove.trim(),
      });
      setShowConfirm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
      setShowConfirm(false);
    } finally {
      setSubmitting(false);
    }
  };

  const requiredCompletedCount = REQUIRED_CHECKLIST_ITEMS.filter((item) =>
    record ? record.checklist[item.key] : checklist[item.key]
  ).length;

  return (
    <div className="record-view">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <button type="button" className="btn" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to Command Center</span>
        </button>

        <div className="ist-pill" style={{ display: 'inline-flex' }}>
          <span>DATE: {dateStr}</span>
        </div>
      </div>

      <div className="surface-card">
        <div className="card-kicker">
          {status === 'completed' && <CheckCircle2 size={15} color="#22c55e" />}
          {status === 'missed' && <XCircle size={15} color="#ef4444" />}
          {status === 'eligible' && <Clock size={15} color="#eab308" />}
          {status === 'future' && <Lock size={15} color="#71717a" />}
          <span>DATE: {formatReadableDate(dateStr)}</span>
        </div>

        <h1 className="section-title" style={{ fontSize: '1.5rem', marginBottom: '6px' }}>
          DAILY PERFORMANCE REPORT
        </h1>

        {status === 'completed' && record && (
          <div
            style={{
              marginTop: '14px',
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid var(--accent-green-border)',
              background: 'var(--accent-green-bg)',
              color: '#86efac',
              fontSize: '0.86rem',
            }}
          >
            <strong>SUBMITTED &amp; PERMANENTLY LOCKED</strong> — Recorded on{' '}
            {new Date(record.submittedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST.
            This report is read-only.
          </div>
        )}

        {status === 'missed' && (
          <div
            style={{
              marginTop: '14px',
              padding: '16px',
              borderRadius: '10px',
              border: '1px solid var(--accent-red-border)',
              background: 'var(--accent-red-bg)',
              color: '#fca5a5',
              fontSize: '0.9rem',
            }}
          >
            <strong>PERMANENTLY MISSED</strong> — The strict submission window for {dateStr} was on{' '}
            {windowDate} between 04:00 AM and 05:00 AM IST. Because the window expired without a
            submission, this date is permanently marked MISSED and cannot be altered.
          </div>
        )}

        {status === 'future' && (
          <div
            style={{
              marginTop: '14px',
              padding: '16px',
              borderRadius: '10px',
              border: '1px solid var(--border-silver)',
              background: 'var(--bg-surface-elevated)',
              color: 'var(--text-secondary)',
              fontSize: '0.9rem',
            }}
          >
            <strong>LOCKED / UNAVAILABLE</strong> — You can only record the previous day&apos;s
            activities. The Daily Performance Report for {dateStr} opens on {windowDate} between{' '}
            <strong>04:00 AM and 05:00 AM IST</strong>.
          </div>
        )}

        {status === 'eligible' && (
          <div
            style={{
              marginTop: '14px',
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid var(--accent-gold-border)',
              background: 'var(--accent-gold-bg)',
              color: '#fef08a',
              fontSize: '0.86rem',
            }}
          >
            <strong>SUBMISSION WINDOW OPEN (04:00–05:00 AM IST)</strong> — Complete your report
            honestly. Once submitted, it becomes permanently read-only.
            {mode === 'local-demo' && (
              <span> (Running in Local/Demo Mode — client clock is not tamper-proof.)</span>
            )}
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              marginTop: '14px',
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid var(--accent-red-border)',
              background: 'var(--accent-red-bg)',
              color: '#fecaca',
              fontSize: '0.86rem',
            }}
          >
            {errorMsg}
          </div>
        )}
      </div>

      {(status === 'eligible' || (status === 'completed' && record)) && (
        <>
          <div className="surface-card">
            <div className="section-heading-row" style={{ marginBottom: '14px' }}>
              <div>
                <h2 className="card-title" style={{ margin: 0 }}>
                  Daily Commitments Checklist ({requiredCompletedCount}/{REQUIRED_CHECKLIST_ITEMS.length} Required)
                </h2>
                <p className="section-subtitle">
                  All 10 required commitments must be completed to count as a streak day.
                </p>
              </div>
            </div>

            <div className="checklist-list">
              {REQUIRED_CHECKLIST_ITEMS.map((item) => {
                const checked = record ? record.checklist[item.key] : checklist[item.key];
                const isReadOnly = status === 'completed';
                return (
                  <label
                    key={item.key}
                    className={`checklist-item${isReadOnly ? ' disabled' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isReadOnly}
                      onChange={() => !isReadOnly && toggleItem(item.key)}
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>

            <div style={{ marginTop: '18px' }}>
              <div className="field-label">
                Optional Activity (Does not reduce completion score or break streak)
              </div>
              <div className="checklist-list">
                {OPTIONAL_CHECKLIST_ITEMS.map((item) => {
                  const checked = record ? record.checklist[item.key] : checklist[item.key];
                  const isReadOnly = status === 'completed';
                  return (
                    <label
                      key={item.key}
                      className={`checklist-item${isReadOnly ? ' disabled' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isReadOnly}
                        onChange={() => !isReadOnly && toggleItem(item.key)}
                      />
                      <span>{item.label}</span>
                      <span className="badge-optional">Optional</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="surface-card">
            <h2 className="card-title" style={{ marginBottom: '16px' }}>
              Daily Reflection &amp; Metrics
            </h2>

            <div className="form-grid">
              <div>
                <label className="field-label">1. Actual Mobile Screen Time</label>
                {status === 'completed' && record ? (
                  <div className="text-input" style={{ fontFamily: 'var(--font-mono)' }}>
                    {formatMinutesToHours(record.screenTimeMinutes)} ({record.screenTimeMinutes} minutes)
                    {record.screenTimeMinutes >= 240 ? ' — Exceeded 4h limit' : ' — Within 4h limit'}
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="number"
                          min={0}
                          max={24}
                          className="text-input"
                          style={{ width: '90px', fontFamily: 'var(--font-mono)' }}
                          value={hours}
                          onChange={(e) => setHours(e.target.value)}
                          aria-label="Screen time hours"
                        />
                        <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>hrs</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="number"
                          min={0}
                          max={59}
                          className="text-input"
                          style={{ width: '90px', fontFamily: 'var(--font-mono)' }}
                          value={minutes}
                          onChange={(e) => setMinutes(e.target.value)}
                          aria-label="Screen time minutes"
                        />
                        <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>mins</span>
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: screenTimeExceedsLimit ? '#fca5a5' : '#86efac' }}>
                        Total: {formatMinutesToHours(totalScreenMinutes)}{' '}
                        {screenTimeExceedsLimit ? '(Exceeds < 4h rule)' : '(Below 4h limit)'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="field-label" htmlFor="study-topics">
                  2. Study Topics Completed
                </label>
                <textarea
                  id="study-topics"
                  className="textarea-input"
                  readOnly={status === 'completed'}
                  value={record ? record.studyTopics : studyTopics}
                  onChange={(e) => setStudyTopics(e.target.value)}
                  placeholder="List chapters, subjects, or problem sets completed across Study Sessions 1–3..."
                />
              </div>

              <div>
                <label className="field-label" htmlFor="daily-reflection">
                  3. Daily Reflection
                </label>
                <textarea
                  id="daily-reflection"
                  className="textarea-input"
                  readOnly={status === 'completed'}
                  value={record ? record.dailyReflection : dailyReflection}
                  onChange={(e) => setDailyReflection(e.target.value)}
                  placeholder="Honest summary of focus, mental clarity, and adherence to Brahmacharya..."
                />
              </div>

              <div>
                <label className="field-label" htmlFor="what-wrong">
                  4. What Went Wrong?
                </label>
                <textarea
                  id="what-wrong"
                  className="textarea-input"
                  readOnly={status === 'completed'}
                  value={record ? record.whatWentWrong : whatWentWrong}
                  onChange={(e) => setWhatWentWrong(e.target.value)}
                  placeholder="Note any distractions, missed blocks, or rule violations and their root cause..."
                />
              </div>

              <div>
                <label className="field-label" htmlFor="what-improve">
                  5. What Can I Improve Tomorrow?
                </label>
                <textarea
                  id="what-improve"
                  className="textarea-input"
                  readOnly={status === 'completed'}
                  value={record ? record.whatToImprove : whatToImprove}
                  onChange={(e) => setWhatToImprove(e.target.value)}
                  placeholder="Concrete corrective action for today and tomorrow..."
                />
              </div>
            </div>

            {status === 'eligible' && (
              <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowConfirm(true)}
                  disabled={submitting}
                >
                  SUBMIT DAILY REPORT
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {showConfirm && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="modal-card">
            <h3 id="confirm-title" className="card-title" style={{ fontSize: '1.1rem' }}>
              Confirm Permanent Submission
            </h3>
            <p style={{ margin: '0 0 10px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              You are submitting the Daily Performance Report for <strong>{dateStr}</strong>.
            </p>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#fca5a5' }}>
              Once submitted, this record becomes permanently read-only and cannot be edited.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn"
                onClick={() => setShowConfirm(false)}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmSubmit}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Confirm & Lock Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
