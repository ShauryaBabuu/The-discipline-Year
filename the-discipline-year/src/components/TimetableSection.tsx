import React from 'react';
import { Moon, Dumbbell, Clock } from 'lucide-react';
import { TIMETABLE } from '../../shared/discipline.ts';

export const TimetableSection: React.FC = () => {
  return (
    <section id="timetable" aria-labelledby="hero-heading">
      <div className="hero-header">
        <div className="campaign-kicker">
          <Clock size={14} />
          <span>25 DECEMBER 2026 – 25 DECEMBER 2027</span>
        </div>
        <h1 id="hero-heading" className="hero-title">
          THE DISCIPLINE YEAR
        </h1>
        <p className="hero-subtitle">One Year. One Commitment. One Transformation.</p>
      </div>

      <div style={{ marginTop: '28px' }}>
        <div className="section-heading-row">
          <div>
            <h2 className="section-title">DAILY TIMETABLE</h2>
            <p className="section-subtitle">
              Structured 24-hour rhythm anchored by a 04:00 AM IST wake-up and 08:00 PM bedtime.
            </p>
          </div>
        </div>

        <div className="timetable-card" role="table" aria-label="Daily Timetable">
          <div className="timetable-header-row" role="row">
            <div role="columnheader">TIME</div>
            <div role="columnheader">ACTIVITY</div>
          </div>
          {TIMETABLE.map((entry) => (
            <div key={`${entry.time}-${entry.activity}`} className="timetable-row" role="row">
              <div className="timetable-time" role="cell">
                {entry.time}
              </div>
              <div className="timetable-activity" role="cell">
                <span>{entry.activity}</span>
                {entry.optional && <span className="badge-optional">Optional</span>}
              </div>
            </div>
          ))}
        </div>

        <div className="info-grid-2">
          <div className="surface-card">
            <div className="card-kicker">
              <Moon size={14} />
              <span>SLEEP-DURATION REMINDER</span>
            </div>
            <h3 className="card-title">Protect Your 8–10 Hours of Sleep</h3>
            <ul className="card-list">
              <li>Waking up at 04:00 AM requires a disciplined 08:00 PM bedtime.</li>
              <li>Aim for 8–10 hours of quality sleep every night for full recovery.</li>
              <li>Do not penalize insufficient sleep or encourage sleep deprivation.</li>
            </ul>
          </div>

          <div className="surface-card">
            <div className="card-kicker">
              <Dumbbell size={14} />
              <span>EXERCISE DETAILS &amp; PROGRESSION</span>
            </div>
            <h3 className="card-title">200 Dand (Push-ups) &amp; 50 Baithak (Squats)</h3>
            <ul className="card-list">
              <li>First month: proposed weekly increase of 10.</li>
              <li>Second month: proposed weekly increase of 5.</li>
              <li>Later: review and set a sustainable target.</li>
            </ul>
            <p className="card-note">
              Progression must remain adjustable and must never force exercise through pain or
              excessive fatigue. Never use exercise as punishment.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
