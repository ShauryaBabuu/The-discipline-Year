import React, { useCallback, useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Lock, Server, AlertTriangle, X } from 'lucide-react';
import {
  CAMPAIGN_MONTHS,
  getISTDateTimeParts,
  getSubmissionEligibility,
  type DailyRecord,
} from '../shared/discipline.ts';
import {
  fetchAppState,
  loginPasscode,
  submitDailyRecord,
  type AppStatePayload,
} from './storage.ts';
import { CalendarWidget } from './components/CalendarWidget.tsx';
import { TimetableSection } from './components/TimetableSection.tsx';
import { RulebookSection } from './components/RulebookSection.tsx';
import { ProgressAndReports } from './components/ProgressAndReports.tsx';
import { DailyRecordView } from './components/DailyRecordView.tsx';

export function App() {
  const [appState, setAppState] = useState<AppStatePayload | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(0);
  const [mobileCalendarOpen, setMobileCalendarOpen] = useState<boolean>(false);
  const [loginInput, setLoginInput] = useState<string>('');
  const [loginError, setLoginError] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    const state = await fetchAppState();
    setAppState(state);
    const syncedNow = new Date(Date.now() + state.clockOffsetMs);
    setNow(syncedNow);

    // Auto-select current campaign month if within Dec 2026 - Dec 2027
    const currentMonthKey = state.ist.dateStr.slice(0, 7);
    const idx = CAMPAIGN_MONTHS.findIndex((m) => m.monthKey === currentMonthKey);
    if (idx >= 0) {
      setActiveMonthIndex(idx);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  useEffect(() => {
    const offset = appState?.clockOffsetMs ?? 0;
    const timer = setInterval(() => {
      setNow(new Date(Date.now() + offset));
    }, 1000);
    return () => clearInterval(timer);
  }, [appState?.clockOffsetMs]);

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    setMobileCalendarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitRecord = async (
    dateStr: string,
    draft: Omit<DailyRecord, 'date' | 'submitted' | 'submittedAt'>
  ) => {
    const mode = appState?.mode ?? 'local-demo';
    const saved = await submitDailyRecord(mode, dateStr, draft);
    setAppState((prev) => {
      if (!prev) return prev;
      const nextRecords = { ...prev.records, [dateStr]: saved };
      return {
        ...prev,
        records: nextRecords,
        eligibility: getSubmissionEligibility(now, nextRecords),
      };
    });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      await loginPasscode(loginInput);
      setLoginInput('');
      await loadState();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Invalid passcode.');
    }
  };

  const scrollToSection = (id: string) => {
    if (selectedDate !== null) {
      setSelectedDate(null);
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const ist = getISTDateTimeParts(now);
  const records = appState?.records ?? {};
  const eligibility = getSubmissionEligibility(now, records);
  const mode = appState?.mode ?? 'local-demo';

  if (appState && appState.authConfigured && !appState.authenticated) {
    return (
      <div className="modal-backdrop">
        <form className="modal-card" onSubmit={handleLogin}>
          <div className="card-kicker">
            <Lock size={14} />
            <span>THE DISCIPLINE YEAR</span>
          </div>
          <h1 className="card-title" style={{ fontSize: '1.25rem' }}>
            Enter Personal Passcode
          </h1>
          <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Access to your discipline records and reports is protected.
          </p>
          <input
            type="password"
            className="text-input"
            placeholder="Passcode"
            value={loginInput}
            onChange={(e) => setLoginInput(e.target.value)}
            autoFocus
            required
          />
          {loginError && (
            <p style={{ margin: '10px 0 0', fontSize: '0.84rem', color: '#fca5a5' }}>
              {loginError}
            </p>
          )}
          <div className="modal-actions">
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Unlock Command Center
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand-mark"
            onClick={() => {
              setSelectedDate(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <span className="brand-dot" />
            <span>THE DISCIPLINE YEAR</span>
          </button>

          <nav className="nav-links" aria-label="Primary navigation">
            <button type="button" className="nav-link" onClick={() => scrollToSection('timetable')}>
              Timetable
            </button>
            <button type="button" className="nav-link" onClick={() => scrollToSection('rulebook')}>
              Rulebook
            </button>
            <button type="button" className="nav-link" onClick={() => scrollToSection('progress')}>
              Streaks
            </button>
            <button
              type="button"
              className="nav-link"
              onClick={() => scrollToSection('monthly-reports')}
            >
              Monthly Reports
            </button>
          </nav>

          <div className="topbar-right">
            <div className={`ist-pill${eligibility.isWindowOpen ? ' window-open' : ''}`}>
              <span>
                {ist.formattedDate} • {ist.formattedTime}
              </span>
            </div>

            <button
              type="button"
              className="mobile-cal-btn"
              aria-label="Open calendar"
              onClick={() => setMobileCalendarOpen(true)}
            >
              <CalendarIcon size={16} />
              <span>Calendar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="app-shell">
        <div className="main-column">
          <div className={`mode-banner${mode === 'local-demo' ? ' demo' : ''}`}>
            <div className="mode-badge">
              {mode === 'server' ? <Server size={14} /> : <AlertTriangle size={14} />}
              <span>
                {mode === 'server'
                  ? 'SERVER-VALIDATED IST • SQLITE + INDEXEDDB'
                  : 'LOCAL / DEMO MODE — CLIENT CLOCK (NOT TAMPER-PROOF)'}
              </span>
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
              {eligibility.isWindowOpen && eligibility.eligibleDate
                ? `OPEN FOR ${eligibility.eligibleDate}`
                : 'WINDOW: 04:00–05:00 AM IST'}
            </span>
          </div>

          {selectedDate ? (
            <DailyRecordView
              key={selectedDate}
              dateStr={selectedDate}
              now={now}
              record={records[selectedDate]}
              mode={mode}
              onBack={() => setSelectedDate(null)}
              onSubmit={handleSubmitRecord}
            />
          ) : (
            <>
              <TimetableSection />
              <RulebookSection />
              <ProgressAndReports
                now={now}
                records={records}
                mode={mode}
                authConfigured={Boolean(appState?.authConfigured)}
                onAuthChanged={loadState}
              />
            </>
          )}
        </div>

        <aside className="calendar-rail" aria-label="Discipline Calendar">
          <div className="calendar-widget-desktop">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '12px',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  letterSpacing: '0.12em',
                  color: 'var(--text-muted)',
                }}
              >
                TRACKER CALENDAR
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  color: 'var(--text-secondary)',
                }}
              >
                2026–2027
              </span>
            </div>

            <CalendarWidget
              now={now}
              records={records}
              selectedDate={selectedDate}
              activeMonthIndex={activeMonthIndex}
              onChangeMonth={setActiveMonthIndex}
              onSelectDate={handleSelectDate}
              eligibility={eligibility}
            />
          </div>
        </aside>
      </main>

      {mobileCalendarOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Discipline Calendar"
        >
          <div className="modal-card" style={{ maxWidth: '380px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '14px',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.78rem',
                  letterSpacing: '0.1em',
                }}
              >
                TRACKER CALENDAR (DEC 2026 – DEC 2027)
              </span>
              <button
                type="button"
                className="cal-nav-btn"
                aria-label="Close calendar"
                onClick={() => setMobileCalendarOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <CalendarWidget
              now={now}
              records={records}
              selectedDate={selectedDate}
              activeMonthIndex={activeMonthIndex}
              onChangeMonth={setActiveMonthIndex}
              onSelectDate={handleSelectDate}
              eligibility={eligibility}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
