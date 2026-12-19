import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  CAMPAIGN_MONTHS,
  getDateStatus,
  isDateInCampaign,
  type DailyRecord,
  type SubmissionEligibility,
} from '../../shared/discipline.ts';

interface CalendarWidgetProps {
  now: Date;
  records: Record<string, DailyRecord>;
  selectedDate: string | null;
  activeMonthIndex: number;
  onChangeMonth: (index: number) => void;
  onSelectDate: (dateStr: string) => void;
  eligibility: SubmissionEligibility;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({
  now,
  records,
  selectedDate,
  activeMonthIndex,
  onChangeMonth,
  onSelectDate,
  eligibility,
}) => {
  const monthDef = CAMPAIGN_MONTHS[activeMonthIndex] ?? CAMPAIGN_MONTHS[0];
  const [yearStr, monthStr] = monthDef.monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr); // 1-12

  const firstDayUTC = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
  const startOffset = (firstDayUTC.getUTCDay() + 6) % 7;

  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(d);
  }

  return (
    <div>
      <div className="cal-header">
        <button
          type="button"
          className="cal-nav-btn"
          aria-label="Previous month"
          disabled={activeMonthIndex <= 0}
          onClick={() => onChangeMonth(activeMonthIndex - 1)}
        >
          <ChevronLeft size={15} />
        </button>
        <div className="cal-month-label">{monthDef.label}</div>
        <button
          type="button"
          className="cal-nav-btn"
          aria-label="Next month"
          disabled={activeMonthIndex >= CAMPAIGN_MONTHS.length - 1}
          onClick={() => onChangeMonth(activeMonthIndex + 1)}
        >
          <ChevronRight size={15} />
        </button>
      </div>

      <div className="cal-weekdays">
        {WEEKDAYS.map((wd) => (
          <div key={wd}>{wd}</div>
        ))}
      </div>

      <div className="cal-grid">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="cal-day empty" />;
          }
          const dateStr = `${yearStr}-${monthStr}-${String(day).padStart(2, '0')}`;
          const inCampaign = isDateInCampaign(dateStr);
          if (!inCampaign) {
            return (
              <div key={dateStr} className="cal-day outside" title="Outside campaign period">
                {day}
              </div>
            );
          }

          const status = getDateStatus(dateStr, now, records);
          const isSelected = selectedDate === dateStr;
          const statusLabel =
            status === 'completed'
              ? 'Completed & Locked'
              : status === 'missed'
                ? 'Missed (Expired)'
                : status === 'eligible'
                  ? 'Eligible Now (04:00–05:00 AM IST)'
                  : 'Future / Unavailable';

          return (
            <button
              key={dateStr}
              type="button"
              className={`cal-day status-${status}${isSelected ? ' selected' : ''}`}
              title={`${dateStr} — ${statusLabel}`}
              aria-label={`${dateStr} ${statusLabel}`}
              onClick={() => onSelectDate(dateStr)}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div className="cal-legend">
        <div className="legend-item">
          <span className="legend-dot green" />
          <span>Completed</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot red" />
          <span>Missed</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot gold" />
          <span>Eligible</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot grey" />
          <span>Future / Locked</span>
        </div>
      </div>

      {eligibility.eligibleDate && (
        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', marginTop: '12px', padding: '9px 12px', fontSize: '0.8rem' }}
          onClick={() => onSelectDate(eligibility.eligibleDate!)}
        >
          Open Eligible Report ({eligibility.eligibleDate})
        </button>
      )}
    </div>
  );
};
