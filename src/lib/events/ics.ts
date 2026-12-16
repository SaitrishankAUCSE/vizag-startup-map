import type { EventItem } from '@/types';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Format an ISO timestamp in Asia/Kolkata (IST, UTC+05:30) as YYYYMMDDTHHMMSS
 * for TZID=Asia/Kolkata ICS properties.
 */
export function formatIstIcsDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (isNaN(date.getTime())) {
    return '20260101T090000';
  }
  // Convert to IST (+05:30)
  const istOffsetMs = 330 * 60 * 1000;
  const ist = new Date(date.getTime() + istOffsetMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = ist.getUTCFullYear();
  const m = pad(ist.getUTCMonth() + 1);
  const d = pad(ist.getUTCDate());
  const h = pad(ist.getUTCHours());
  const min = pad(ist.getUTCMinutes());
  const s = pad(ist.getUTCSeconds());
  return `${y}${m}${d}T${h}${min}${s}`;
}

function escapeIcsText(input: string): string {
  return (input || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Generate a standards-compliant .ics calendar invite with Asia/Kolkata VTIMEZONE.
 */
export function generateEventIcs(event: EventItem, appUrl = 'https://vizag-startup-map.vercel.app'): string {
  const dtStart = formatIstIcsDateTime(event.start_at);
  const dtEnd = formatIstIcsDateTime(event.end_at || event.start_at);
  const dtStamp = formatIstIcsDateTime(event.created_at || new Date().toISOString()) + 'Z';
  const location = [event.venue_name, event.address].filter(Boolean).join(', ');
  const description = [
    event.short_description,
    '',
    `Organizer: ${event.organizer_name}`,
    `Cost: ${event.cost_text}`,
    `Official link: ${event.official_url}`,
    `Listed on Vizag Startup Map: ${appUrl}/events/${event.slug}`,
  ].join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vizag Startup Map//Events Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Kolkata',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0530',
    'TZOFFSETTO:+0530',
    'TZNAME:IST',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(event.id || event.slug)}@vizag-startup-map.vercel.app`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Asia/Kolkata:${dtStart}`,
    `DTEND;TZID=Asia/Kolkata:${dtEnd}`,
    `SUMMARY:${escapeIcsText(event.status === 'cancelled' ? `[CANCELLED] ${event.title}` : event.title)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `URL:${event.official_url}`,
    `STATUS:${event.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
}

/**
 * Events remain in Upcoming until 24 hours after their end_at timestamp.
 * After 24 hours past end_at, they automatically move to Past Archive.
 */
export function isEventUpcoming(event: Pick<EventItem, 'start_at' | 'end_at' | 'status'>, nowMs = Date.now()): boolean {
  if (event.status === 'pending' || event.status === 'rejected') return false;
  const endMs = new Date(event.end_at || event.start_at).getTime();
  if (isNaN(endMs)) return false;
  return nowMs <= endMs + TWENTY_FOUR_HOURS_MS;
}

/**
 * Check if an upcoming event occurs within the next 7 days ("This week in Vizag").
 */
export function isEventThisWeek(event: Pick<EventItem, 'start_at' | 'end_at' | 'status'>, nowMs = Date.now()): boolean {
  if (event.status !== 'approved') return false;
  const startMs = new Date(event.start_at).getTime();
  if (isNaN(startMs)) return false;
  return startMs >= nowMs - TWENTY_FOUR_HOURS_MS && startMs <= nowMs + SEVEN_DAYS_MS;
}
