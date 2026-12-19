export const CAMPAIGN_START = '2026-12-25';
export const CAMPAIGN_END = '2027-12-25';
export const TIMEZONE = 'Asia/Kolkata';

export type DateStatus = 'completed' | 'missed' | 'future' | 'eligible';

export interface TimetableEntry {
  time: string;
  activity: string;
  optional?: boolean;
  category: 'routine' | 'exercise' | 'study' | 'spiritual' | 'rest';
}

export const TIMETABLE: TimetableEntry[] = [
  { time: '04:00 – 04:20 AM', activity: 'Wake Up, Freshen Up & Drink Water', category: 'routine' },
  { time: '04:20 – 05:10 AM', activity: 'Physical Exercise', category: 'exercise' },
  { time: '05:10 – 05:30 AM', activity: 'Rest', category: 'rest' },
  { time: '05:30 – 06:30 AM', activity: 'Morning Walk', optional: true, category: 'exercise' },
  { time: '06:30 – 07:00 AM', activity: 'Personal Time', category: 'routine' },
  { time: '07:00 – 09:00 AM', activity: 'Study Session 1', category: 'study' },
  { time: '09:00 – 10:00 AM', activity: 'Break', category: 'rest' },
  { time: '10:00 AM – 12:00 PM', activity: 'Study Session 2', category: 'study' },
  { time: '12:00 – 02:00 PM', activity: 'Bath, Lunch & Rest', category: 'rest' },
  { time: '02:00 – 03:00 PM', activity: 'Study Session 3', category: 'study' },
  { time: '03:00 – 03:30 PM', activity: 'Pranayama & Naam Jap', category: 'spiritual' },
  { time: '03:30 – 04:15 PM', activity: 'Relaxation', category: 'rest' },
  { time: '04:15 – 06:00 PM', activity: 'Outdoor Time', category: 'routine' },
  { time: '06:00 – 08:00 PM', activity: 'Free Time', category: 'rest' },
  { time: '08:00 PM', activity: 'Recommended Bedtime', category: 'rest' },
];

export interface RuleSection {
  id: string;
  code: string;
  title: string;
  principles: string[];
  consequenceTitle?: string;
  consequences?: string[];
  note?: string;
}

export const RULES: RuleSection[] = [
  {
    id: 'rule-01',
    code: 'RULE 01',
    title: 'EARLY RISING',
    principles: [
      'Wake up at 4:00 AM.',
      'Do not return to bed after getting up.',
    ],
    consequenceTitle: 'If I miss the wake-up time without a valid reason:',
    consequences: [
      'No entertainment or social media for that day.',
      'Add 30 minutes of extra study, provided I am adequately rested.',
      'Record the reason in my diary.',
    ],
  },
  {
    id: 'rule-02',
    code: 'RULE 02',
    title: 'STUDY DISCIPLINE',
    principles: [
      'Complete all three daily study sessions.',
    ],
    consequenceTitle: 'If I miss a study session without a valid reason:',
    consequences: [
      'No entertainment or social media for the next 3 days.',
      'Complete the missed topic as soon as reasonably possible.',
      'Record the reason in my diary.',
      'Do not abandon the remaining study sessions.',
    ],
  },
  {
    id: 'rule-03',
    code: 'RULE 03',
    title: 'RESPECT TOWARDS WOMEN',
    principles: [
      'Always respect women.',
      'Never look at anyone in a disrespectful way.',
      'Never make inappropriate comments.',
      'Never judge anyone by physical appearance.',
      'Maintain dignity and respectful behaviour.',
    ],
  },
  {
    id: 'rule-04',
    code: 'RULE 04',
    title: 'CONTROL OVER THOUGHTS',
    principles: [
      'Do not deliberately dwell on inappropriate fantasies.',
      'Redirect attention towards productive activities.',
      'Do not blame yourself for involuntary thoughts.',
      'Maintain mental discipline and self-awareness.',
    ],
  },
  {
    id: 'rule-05',
    code: 'RULE 05',
    title: 'MOBILE SCREEN TIME',
    principles: [
      'Daily mobile screen time must remain BELOW 4 HOURS.',
      'Even 4 hours and 1 minute counts as exceeding the limit.',
    ],
    consequenceTitle: 'If the limit is exceeded:',
    consequences: [
      'No social media or entertainment apps for the next 48 hours.',
      'Essential phone usage remains permitted.',
      'Record the screen time and reason in the diary.',
    ],
    note: 'Laptop usage for studying is not included in the mobile screen-time limit.',
  },
  {
    id: 'rule-06',
    code: 'RULE 06',
    title: 'EXERCISE CONSISTENCY',
    principles: [
      'Follow the planned exercise progression while respecting physical recovery and personal capacity.',
      'Never use physical exercise as punishment.',
    ],
  },
  {
    id: 'rule-07',
    code: 'RULE 07',
    title: 'WEEKLY REVIEW',
    principles: [
      'Every Sunday:',
      'Review the previous week\'s performance.',
      'Check study consistency.',
      'Review exercise progress.',
      'Review screen time.',
      'Review Brahmacharya rules.',
      'Set goals for the upcoming week.',
    ],
  },
];

export interface ChecklistItemDef {
  key: keyof DailyChecklist;
  label: string;
  optional?: boolean;
}

export interface DailyChecklist {
  wokeUpAt4AM: boolean;
  morningRoutine: boolean;
  physicalExercise: boolean;
  studySession1: boolean;
  studySession2: boolean;
  studySession3: boolean;
  pranayamaNaamJap: boolean;
  brahmacharyaRules: boolean;
  screenTimeBelow4Hours: boolean;
  followedTimetable: boolean;
  morningWalk: boolean;
}

export const REQUIRED_CHECKLIST_ITEMS: ChecklistItemDef[] = [
  { key: 'wokeUpAt4AM', label: 'Woke up at 04:00 AM' },
  { key: 'morningRoutine', label: 'Completed morning routine' },
  { key: 'physicalExercise', label: 'Completed physical exercise' },
  { key: 'studySession1', label: 'Completed Study Session 1' },
  { key: 'studySession2', label: 'Completed Study Session 2' },
  { key: 'studySession3', label: 'Completed Study Session 3' },
  { key: 'pranayamaNaamJap', label: 'Completed Pranayama & Naam Jap' },
  { key: 'brahmacharyaRules', label: 'Followed Brahmacharya Rules' },
  { key: 'screenTimeBelow4Hours', label: 'Maintained Mobile Screen Time Below 4 Hours' },
  { key: 'followedTimetable', label: 'Followed the daily timetable' },
];

export const OPTIONAL_CHECKLIST_ITEMS: ChecklistItemDef[] = [
  { key: 'morningWalk', label: 'Completed Morning Walk', optional: true },
];

export interface DailyRecord {
  date: string; // YYYY-MM-DD
  checklist: DailyChecklist;
  screenTimeMinutes: number;
  studyTopics: string;
  dailyReflection: string;
  whatWentWrong: string;
  whatToImprove: string;
  submitted: boolean;
  submittedAt: string; // ISO timestamp
}

export interface ISTParts {
  dateStr: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  formattedTime: string;
  formattedDate: string;
}

export function getISTDateTimeParts(date: Date = new Date()): ISTParts {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') {
      map[p.type] = p.value;
    }
  }

  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  let hour = Number(map.hour);
  if (hour === 24) hour = 0;
  const minute = Number(map.minute);
  const second = Number(map.second);

  const dateStr = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const formattedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')} IST`;

  const displayDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);

  return {
    dateStr,
    year,
    month,
    day,
    hour,
    minute,
    second,
    formattedTime,
    formattedDate: displayDate,
  };
}

export function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function isDateInCampaign(dateStr: string): boolean {
  return dateStr >= CAMPAIGN_START && dateStr <= CAMPAIGN_END;
}

export function getAllCampaignDates(): string[] {
  const dates: string[] = [];
  let cur = CAMPAIGN_START;
  while (cur <= CAMPAIGN_END) {
    dates.push(cur);
    cur = addDays(cur, 1);
  }
  return dates;
}

export function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

export interface SubmissionEligibility {
  todayIST: string;
  yesterdayIST: string;
  isWindowOpen: boolean; // true only between 04:00:00 and 04:59:59 IST
  eligibleDate: string | null;
  reason: string;
  secondsUntilChange: number;
}

export function getSubmissionEligibility(
  now: Date,
  recordsMap: Record<string, DailyRecord>
): SubmissionEligibility {
  const ist = getISTDateTimeParts(now);
  const todayIST = ist.dateStr;
  const yesterdayIST = addDays(todayIST, -1);
  const isWindowOpen = ist.hour === 4;

  const secondsIntoDay = ist.hour * 3600 + ist.minute * 60 + ist.second;
  let secondsUntilChange = 0;
  if (ist.hour < 4) {
    secondsUntilChange = 4 * 3600 - secondsIntoDay;
  } else if (ist.hour === 4) {
    secondsUntilChange = 5 * 3600 - secondsIntoDay;
  } else {
    secondsUntilChange = 24 * 3600 - secondsIntoDay + 4 * 3600;
  }

  if (!isDateInCampaign(yesterdayIST)) {
    return {
      todayIST,
      yesterdayIST,
      isWindowOpen,
      eligibleDate: null,
      reason:
        yesterdayIST < CAMPAIGN_START
          ? `The Discipline Year begins on 25 December 2026. The first Daily Record (${CAMPAIGN_START}) opens on 26 December 2026 at 04:00 AM IST.`
          : 'The Discipline Year campaign period (25 Dec 2026 – 25 Dec 2027) has concluded.',
      secondsUntilChange,
    };
  }

  if (recordsMap[yesterdayIST]?.submitted) {
    return {
      todayIST,
      yesterdayIST,
      isWindowOpen,
      eligibleDate: null,
      reason: `Yesterday's record (${yesterdayIST}) has already been submitted and is permanently locked.`,
      secondsUntilChange,
    };
  }

  if (ist.hour < 4) {
    return {
      todayIST,
      yesterdayIST,
      isWindowOpen: false,
      eligibleDate: null,
      reason: `Submission window for ${yesterdayIST} opens today at 04:00 AM IST.`,
      secondsUntilChange,
    };
  }

  if (ist.hour >= 5) {
    return {
      todayIST,
      yesterdayIST,
      isWindowOpen: false,
      eligibleDate: null,
      reason: `The 04:00–05:00 AM IST submission window for ${yesterdayIST} has closed. That date is now permanently marked MISSED.`,
      secondsUntilChange,
    };
  }

  return {
    todayIST,
    yesterdayIST,
    isWindowOpen: true,
    eligibleDate: yesterdayIST,
    reason: `Submission window is OPEN for ${yesterdayIST} until 05:00 AM IST.`,
    secondsUntilChange,
  };
}

export function getDateStatus(
  dateStr: string,
  now: Date,
  recordsMap: Record<string, DailyRecord>
): DateStatus {
  if (!isDateInCampaign(dateStr)) {
    return 'future';
  }

  if (recordsMap[dateStr]?.submitted) {
    return 'completed';
  }

  const ist = getISTDateTimeParts(now);
  const windowDate = addDays(dateStr, 1);

  // If today in IST is past the windowDate, or it's the windowDate at/after 05:00 AM IST -> missed
  if (ist.dateStr > windowDate || (ist.dateStr === windowDate && ist.hour >= 5)) {
    return 'missed';
  }

  // If today in IST is the windowDate and hour is 4 (04:00 - 04:59:59 IST) -> eligible
  if (ist.dateStr === windowDate && ist.hour === 4) {
    return 'eligible';
  }

  // Otherwise it is either today (cannot submit until tomorrow 4 AM), yesterday before 4 AM, or a future date
  return 'future';
}

export function isAllRequiredCompleted(record: DailyRecord): boolean {
  return REQUIRED_CHECKLIST_ITEMS.every((item) => Boolean(record.checklist[item.key]));
}

export interface OverallStats {
  currentStreak: number;
  longestStreak: number;
  totalCompletedDays: number;
  totalSubmittedDays: number;
  totalMissedDays: number;
  overallCompletionPercentage: number;
  totalCampaignDays: number;
  elapsedDays: number;
}

export function computeOverallStats(
  now: Date,
  recordsMap: Record<string, DailyRecord>
): OverallStats {
  const allDates = getAllCampaignDates();
  let totalCompletedDays = 0;
  let totalSubmittedDays = 0;
  let totalMissedDays = 0;
  let longestStreak = 0;
  let runningStreak = 0;

  for (const dateStr of allDates) {
    const status = getDateStatus(dateStr, now, recordsMap);
    const rec = recordsMap[dateStr];

    if (status === 'completed' && rec) {
      totalSubmittedDays += 1;
      if (isAllRequiredCompleted(rec)) {
        totalCompletedDays += 1;
        runningStreak += 1;
        if (runningStreak > longestStreak) {
          longestStreak = runningStreak;
        }
      } else {
        runningStreak = 0;
      }
    } else if (status === 'missed') {
      totalMissedDays += 1;
      runningStreak = 0;
    }
  }

  // Current streak: count backwards from the most recent closed/completed day
  // (ignore 'eligible' or 'future' days at the tail so an active day before 5 AM doesn't wipe current streak)
  let currentStreak = 0;
  for (let i = allDates.length - 1; i >= 0; i--) {
    const dateStr = allDates[i];
    const status = getDateStatus(dateStr, now, recordsMap);
    const rec = recordsMap[dateStr];

    if (status === 'future' || status === 'eligible') {
      continue;
    }
    if (status === 'completed' && rec && isAllRequiredCompleted(rec)) {
      currentStreak += 1;
    } else {
      break;
    }
  }

  const elapsedDays = totalSubmittedDays + totalMissedDays;
  const overallCompletionPercentage =
    elapsedDays > 0 ? Math.round((totalCompletedDays / elapsedDays) * 1000) / 10 : 0;

  return {
    currentStreak,
    longestStreak,
    totalCompletedDays,
    totalSubmittedDays,
    totalMissedDays,
    overallCompletionPercentage,
    totalCampaignDays: allDates.length,
    elapsedDays,
  };
}

export interface MonthlyStat {
  monthKey: string; // YYYY-MM
  label: string;
  totalDays: number;
  completedDays: number;
  submittedDays: number;
  missedDays: number;
  completionPercentage: number;
  studyConsistency: number;
  avgMobileScreenTimeMinutes: number | null;
  brahmacharyaCompliance: number;
  exerciseConsistency: number;
}

export const CAMPAIGN_MONTHS: { monthKey: string; label: string }[] = [
  { monthKey: '2026-12', label: 'December 2026' },
  { monthKey: '2027-01', label: 'January 2027' },
  { monthKey: '2027-02', label: 'February 2027' },
  { monthKey: '2027-03', label: 'March 2027' },
  { monthKey: '2027-04', label: 'April 2027' },
  { monthKey: '2027-05', label: 'May 2027' },
  { monthKey: '2027-06', label: 'June 2027' },
  { monthKey: '2027-07', label: 'July 2027' },
  { monthKey: '2027-08', label: 'August 2027' },
  { monthKey: '2027-09', label: 'September 2027' },
  { monthKey: '2027-10', label: 'October 2027' },
  { monthKey: '2027-11', label: 'November 2027' },
  { monthKey: '2027-12', label: 'December 2027' },
];

export function computeMonthlyStats(
  now: Date,
  recordsMap: Record<string, DailyRecord>
): MonthlyStat[] {
  const allDates = getAllCampaignDates();
  const byMonth = new Map<string, string[]>();

  for (const m of CAMPAIGN_MONTHS) {
    byMonth.set(m.monthKey, []);
  }
  for (const d of allDates) {
    const mk = d.slice(0, 7);
    byMonth.get(mk)?.push(d);
  }

  return CAMPAIGN_MONTHS.map(({ monthKey, label }) => {
    const dates = byMonth.get(monthKey) ?? [];
    let completedDays = 0;
    let submittedDays = 0;
    let missedDays = 0;
    let studyAll3Count = 0;
    let brahmacharyaCount = 0;
    let exerciseCount = 0;
    let screenTimeSum = 0;
    let screenTimeCount = 0;

    for (const d of dates) {
      const status = getDateStatus(d, now, recordsMap);
      const rec = recordsMap[d];
      if (status === 'completed' && rec) {
        submittedDays += 1;
        if (isAllRequiredCompleted(rec)) {
          completedDays += 1;
        }
        if (
          rec.checklist.studySession1 &&
          rec.checklist.studySession2 &&
          rec.checklist.studySession3
        ) {
          studyAll3Count += 1;
        }
        if (rec.checklist.brahmacharyaRules) {
          brahmacharyaCount += 1;
        }
        if (rec.checklist.physicalExercise) {
          exerciseCount += 1;
        }
        if (typeof rec.screenTimeMinutes === 'number' && !Number.isNaN(rec.screenTimeMinutes)) {
          screenTimeSum += rec.screenTimeMinutes;
          screenTimeCount += 1;
        }
      } else if (status === 'missed') {
        missedDays += 1;
      }
    }

    const elapsed = submittedDays + missedDays;
    const pct = (count: number) => (elapsed > 0 ? Math.round((count / elapsed) * 1000) / 10 : 0);

    return {
      monthKey,
      label,
      totalDays: dates.length,
      completedDays,
      submittedDays,
      missedDays,
      completionPercentage: pct(completedDays),
      studyConsistency: pct(studyAll3Count),
      avgMobileScreenTimeMinutes:
        screenTimeCount > 0 ? Math.round(screenTimeSum / screenTimeCount) : null,
      brahmacharyaCompliance: pct(brahmacharyaCount),
      exerciseConsistency: pct(exerciseCount),
    };
  });
}

export function createEmptyChecklist(): DailyChecklist {
  return {
    wokeUpAt4AM: false,
    morningRoutine: false,
    physicalExercise: false,
    studySession1: false,
    studySession2: false,
    studySession3: false,
    pranayamaNaamJap: false,
    brahmacharyaRules: false,
    screenTimeBelow4Hours: false,
    followedTimetable: false,
    morningWalk: false,
  };
}

export function formatMinutesToHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}
