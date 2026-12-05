import { HOLIDAYS } from '../../config/holidays.ts';
import { REVIEW_SLA_DAYS } from '../../config/features.ts';

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Format a Date in Asia/Kolkata (IST) as YYYY-MM-DD.
 */
export function toIstDateString(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Return true if the date falls on Monday–Friday (IST) and is not in holidays[].
 */
export function isWorkingDay(date: Date, holidays: string[] = HOLIDAYS): boolean {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const day = ist.getUTCDay(); // 0 = Sun, 6 = Sat
  if (day === 0 || day === 6) return false;
  const dateStr = toIstDateString(date);
  return !holidays.includes(dateStr);
}

/**
 * Add N working days (Mon-Fri excluding holidays) to a start timestamp.
 */
export function addWorkingDays(
  startDate: Date | string,
  workingDays: number = REVIEW_SLA_DAYS,
  holidays: string[] = HOLIDAYS
): Date {
  const cursor = new Date(typeof startDate === 'string' ? startDate : startDate.getTime());
  if (isNaN(cursor.getTime())) {
    return new Date();
  }

  let added = 0;
  let guard = 0;
  while (added < workingDays && guard < 365) {
    cursor.setTime(cursor.getTime() + DAY_MS);
    if (isWorkingDay(cursor, holidays)) {
      added += 1;
    }
    guard += 1;
  }
  return cursor;
}

/**
 * Count working days elapsed from startDate (exclusive of start calendar day) up to endDate (inclusive).
 */
export function countWorkingDaysBetween(
  startDate: Date | string,
  endDate: Date | string = new Date(),
  holidays: string[] = HOLIDAYS
): number {
  const start = new Date(typeof startDate === 'string' ? startDate : startDate.getTime());
  const end = new Date(typeof endDate === 'string' ? endDate : endDate.getTime());
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;

  const startDay = toIstDateString(start);
  const endDay = toIstDateString(end);
  if (endDay <= startDay) return 0;

  const cursor = new Date(start.getTime());
  let count = 0;
  let guard = 0;
  while (toIstDateString(cursor) < endDay && guard < 365) {
    cursor.setTime(cursor.getTime() + DAY_MS);
    if (isWorkingDay(cursor, holidays)) {
      count += 1;
    }
    guard += 1;
  }
  return count;
}

export type SlaState = 'on_time' | 'due_today' | 'overdue';

export function getSlaStatus(
  submittedAt: string,
  now: Date = new Date(),
  slaDays: number = REVIEW_SLA_DAYS,
  holidays: string[] = HOLIDAYS
): {
  state: SlaState;
  workingDaysElapsed: number;
  expectedReviewDate: Date;
  expectedReviewDateFormatted: string;
} {
  const workingDaysElapsed = countWorkingDaysBetween(submittedAt, now, holidays);
  const expectedReviewDate = addWorkingDays(submittedAt, slaDays, holidays);
  const expectedReviewDateFormatted = expectedReviewDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

  let state: SlaState = 'on_time';
  if (workingDaysElapsed > slaDays) {
    state = 'overdue';
  } else if (workingDaysElapsed === slaDays) {
    state = 'due_today';
  }

  return {
    state,
    workingDaysElapsed,
    expectedReviewDate,
    expectedReviewDateFormatted,
  };
}
