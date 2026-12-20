import { describe, expect, it } from 'vitest';
import { buildMatchIcs, parseMatchTime } from '../icsExport';
import { parseSchedulePayload } from '../sheetParser';
import { DEMO_SCHEDULE_PAYLOAD } from '../../data/demoSchedule';

describe('parseMatchTime', () => {
  it('parses 12-hour and 24-hour time formats', () => {
    expect(parseMatchTime('9:00 AM')).toEqual({ hours: 9, minutes: 0 });
    expect(parseMatchTime('1:30 PM')).toEqual({ hours: 13, minutes: 30 });
    expect(parseMatchTime('12:00 PM')).toEqual({ hours: 12, minutes: 0 });
    expect(parseMatchTime('14:15')).toEqual({ hours: 14, minutes: 15 });
    expect(parseMatchTime('')).toBeNull();
  });
});

describe('buildMatchIcs', () => {
  it('generates a timed HST calendar event with VTIMEZONE and schedule change prefix', () => {
    const schedule = parseSchedulePayload(
      DEMO_SCHEDULE_PAYLOAD,
      new Date('2026-12-19T20:00:00Z')
    );

    const week2 = schedule.matches[1]; // 10-Jan, 11:30 AM, yellow highlight
    const ics = buildMatchIcs(schedule, week2);

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('TZID:Pacific/Honolulu');
    expect(ics).toContain('DTSTART;TZID=Pacific/Honolulu:20270110T113000');
    expect(ics).toContain('DTEND;TZID=Pacific/Honolulu:20270110T133000');
    expect(ics).toContain('SUMMARY:[Schedule Change]');
    expect(ics).toContain('LOCATION:Manoa Valley Courts');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('falls back to an all-day event when match time is blank', () => {
    const schedule = parseSchedulePayload(
      DEMO_SCHEDULE_PAYLOAD,
      new Date('2026-12-19T20:00:00Z')
    );
    const untimed = { ...schedule.matches[0], time: '' };
    const ics = buildMatchIcs(schedule, untimed);

    expect(ics).toContain('DTSTART;VALUE=DATE:20270103');
    expect(ics).toContain('DTEND;VALUE=DATE:20270104');
  });
});
