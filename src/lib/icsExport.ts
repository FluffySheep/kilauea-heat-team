import type { MatchColumn, ParsedSchedule } from '../types/schedule';

interface ParsedTime {
  hours: number;
  minutes: number;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function parseMatchTime(raw: string): ParsedTime | null {
  const cleaned = (raw || '').trim();
  if (!cleaned) return null;

  // Match first time occurrence, e.g. "9:00 AM", "1:30pm", "10 AM", "14:00"
  const match = cleaned.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3]?.toLowerCase();

  if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes > 59) return null;

  if (meridiem === 'pm' && hours < 12) {
    hours += 12;
  } else if (meridiem === 'am' && hours === 12) {
    hours = 0;
  }

  if (hours < 0 || hours > 23) return null;
  return { hours, minutes };
}

function formatCompactDate(isoDate: string): string {
  return isoDate.replace(/-/g, '');
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}${mm}${dd}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Generates an RFC 5545 .ics calendar file for a single match in Pacific/Honolulu time.
 * Works across Apple Calendar, Outlook, and any calendar app without requiring Gmail.
 */
export function buildMatchIcs(schedule: ParsedSchedule, match: MatchColumn): string {
  if (!match.isoDate) {
    throw new Error('Cannot generate calendar event without a valid match date.');
  }

  const summaryBase = match.vsTeam
    ? `${schedule.title}: vs ${match.vsTeam}`
    : `${schedule.title} Match`;
  const summary = match.hasScheduleChange ? `[Schedule Change] ${summaryBase}` : summaryBase;

  const descriptionLines = [
    `Team: ${schedule.title}`,
    match.vsTeam ? `Opponent: ${match.vsTeam}` : null,
    match.time ? `Match Time: ${match.time}` : null,
    match.location ? `Location: ${match.location}` : null,
    schedule.captainName
      ? `Captain: ${schedule.captainName}${schedule.captainPhone ? ` (${schedule.captainPhone})` : ''}`
      : null,
    match.oppCaptainPhone ? `Opponent Captain Phone: ${match.oppCaptainPhone}` : null,
    match.hasScheduleChange
      ? `Notice: Yellow highlight on schedule (${match.changedFields.join(', ')})`
      : null,
  ].filter(Boolean) as string[];

  const uid = `match-${match.isoDate}-col${match.colIndex}@kilauea-heat-team`;
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const parsedTime = parseMatchTime(match.time);

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kilauea Heat Team//Schedule Showcase//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  if (parsedTime) {
    // Hawaii Standard Time (UTC-10 year-round, no DST)
    lines.push(
      'BEGIN:VTIMEZONE',
      'TZID:Pacific/Honolulu',
      'BEGIN:STANDARD',
      'DTSTART:19470608T020000',
      'TZOFFSETFROM:-1000',
      'TZOFFSETTO:-1000',
      'TZNAME:HST',
      'END:STANDARD',
      'END:VTIMEZONE'
    );
  }

  lines.push('BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${dtStamp}`);

  if (parsedTime) {
    const dateCompact = formatCompactDate(match.isoDate);
    const startH = pad2(parsedTime.hours);
    const startM = pad2(parsedTime.minutes);
    // Default 2-hour tennis match block (capped safely within same day)
    const endTotalMinutes = Math.min(parsedTime.hours * 60 + parsedTime.minutes + 120, 23 * 60 + 59);
    const endH = pad2(Math.floor(endTotalMinutes / 60));
    const endM = pad2(endTotalMinutes % 60);

    lines.push(
      `DTSTART;TZID=Pacific/Honolulu:${dateCompact}T${startH}${startM}00`,
      `DTEND;TZID=Pacific/Honolulu:${dateCompact}T${endH}${endM}00`
    );
  } else {
    const startCompact = formatCompactDate(match.isoDate);
    const endCompact = addDaysIso(match.isoDate, 1);
    lines.push(`DTSTART;VALUE=DATE:${startCompact}`, `DTEND;VALUE=DATE:${endCompact}`);
  }

  lines.push(`SUMMARY:${escapeIcsText(summary)}`);
  if (match.location) {
    lines.push(`LOCATION:${escapeIcsText(match.location)}`);
  }
  lines.push(`DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');

  return lines.join('\r\n');
}

export function downloadMatchIcs(schedule: ParsedSchedule, match: MatchColumn): void {
  const content = buildMatchIcs(schedule, match);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSlug = (match.isoDate || match.dateLabel).replace(/[^a-zA-Z0-9-]+/g, '-');
  link.href = url;
  link.download = `kilauea-heat-${safeSlug}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
