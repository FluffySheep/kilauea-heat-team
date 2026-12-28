import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildMatchDayExportData,
  buildMatchDayFilename,
  getNextUpcomingMatch,
  getUpcomingMatches,
} from '../matchDayExport';
import { downloadMatchDayPng, renderMatchDayCanvas } from '../matchDayPng';
import { parseSchedulePayload } from '../sheetParser';
import { TEST_SCHEDULE_PAYLOAD } from '../../test/fixtures';
import type { RawSheetPayload } from '../../types/schedule';

function createMockCanvas2dContext() {
  const fillTextCalls: string[] = [];
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    scale: vi.fn(),
    clip: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    fillRect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    setLineDash: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 6.5 })),
    fillText: vi.fn((text: string) => {
      fillTextCalls.push(String(text));
    }),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  } as unknown as CanvasRenderingContext2D;
  return { ctx, fillTextCalls };
}

describe('matchDayExport', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('picks the next upcoming non-BYE match and skips past dates and BYEs', () => {
    const firstMatchSchedule = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-27T20:00:00Z')
    );
    expect(getNextUpcomingMatch(firstMatchSchedule)?.dateLabel).toBe('3-Jan');

    // After 17-Jan (next column is 24-Jan BYE, followed by 31-Jan Team Delta)
    const afterJan17 = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2027-01-19T20:00:00Z')
    );
    expect(getNextUpcomingMatch(afterJan17)?.dateLabel).toBe('31-Jan');
    expect(getNextUpcomingMatch(afterJan17)?.vsTeam).toBe('Team Delta');

    // All matches in the past -> returns null
    const allPast = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2028-01-01T00:00:00Z')
    );
    expect(getNextUpcomingMatch(allPast)).toBeNull();
  });

  it('lists and slices upcoming non-BYE matches cleanly with getUpcomingMatches', () => {
    const schedule = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-27T20:00:00Z')
    );
    expect(getUpcomingMatches(schedule, 1).map((m) => m.dateLabel)).toEqual(['3-Jan']);
    expect(getUpcomingMatches(schedule, 2).map((m) => m.dateLabel)).toEqual(['3-Jan', '10-Jan']);
    expect(getUpcomingMatches(schedule, 4).map((m) => m.dateLabel)).toEqual([
      '3-Jan',
      '10-Jan',
      '17-Jan',
      '31-Jan',
    ]);
    const allUpcoming = getUpcomingMatches(schedule);
    expect(allUpcoming.some((m) => m.isBye)).toBe(false);
    expect(allUpcoming.length).toBeGreaterThan(4);

    const allPast = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2028-01-01T00:00:00Z')
    );
    expect(getUpcomingMatches(allPast)).toEqual([]);
  });

  it('builds line pairings with ball balances, trimmed name matching, court totals, and capped recent log', () => {
    const schedule = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-27T20:00:00Z')
    );
    const jan3 = schedule.matches[0];
    const data = buildMatchDayExportData(schedule, jan3, 'Dec 27, 2026');

    expect(data.matches).toHaveLength(1);
    expect(data.hasAssignedLineup).toBe(true);
    expect(data.lines).toHaveLength(3);
    expect(data.lines[0].displayLabel).toBe('Line 1');
    expect(data.lines[0].women[0].player.name).toBe('Maya Tanaka');
    expect(data.lines[0].women[0].balls?.onHand).toBe(2);
    expect(data.lines[0].men[0].player.name).toBe('Daniel Cho');
    expect(data.lines[0].men[0].balls?.onHand).toBe(2);
    expect(data.lines[0].courtBallsOnHand).toBe(4);
    expect(data.lines[0].combinedRating).toBe(7.0);

    // Line 2: Claire Santos (1 ball) + Alex Rivera (2 balls) = 3 balls on court
    expect(data.lines[1].courtBallsOnHand).toBe(3);

    // Devon Brooks has trailing space in schedule fixture; should still link to Balls entry
    const devon = data.availableMen.find((m) => m.player.name === 'Devon Brooks');
    expect(devon).toBeDefined();
    expect(devon?.balls?.name).toBe('Devon Brooks');
    expect(devon?.balls?.onHand).toBe(0);

    expect(data.unavailablePlayers.map((p) => p.player.name)).toEqual([
      'Hannah Park',
      'Marcus Lee',
    ]);

    // Balls section summary & match assignment links
    expect(data.balls.hasBallsData).toBe(true);
    expect(data.balls.reserveLeft).toBe(12);
    const mayaBallRow = data.balls.sections[0].rows.find((r) => r.name === 'Maya Tanaka');
    expect(mayaBallRow?.matchAssignment).toEqual({
      label: 'Line 1',
      lineNumber: 1,
      isTentative: false,
    });
    expect(mayaBallRow?.matchAssignments).toEqual([
      { dateLabel: '3-Jan', label: 'Line 1', lineNumber: 1, isTentative: false },
    ]);

    // Recent log capped at 5 newest entries (fixture has 9)
    expect(data.balls.totalLogCount).toBe(9);
    expect(data.balls.recentLog).toHaveLength(5);
    expect(data.balls.recentLog[0].notes).toBe('Topped back up');
  });

  it('builds multi-week export data with per-week ball matchAssignments', () => {
    const schedule = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-27T20:00:00Z')
    );
    const twoWeeks = getUpcomingMatches(schedule, 2);
    const data = buildMatchDayExportData(schedule, twoWeeks, 'Dec 27, 2026');

    expect(data.matches).toHaveLength(2);
    expect(data.matches[0].match.vsTeam).toBe('Team Alpha');
    expect(data.matches[1].match.vsTeam).toBe('Team Beta');

    // Claire Santos plays Line 2 on 3-Jan and Line 1 on 10-Jan
    const claireRow = data.balls.sections[0].rows.find((r) => r.name === 'Claire Santos');
    expect(claireRow?.matchAssignments).toEqual([
      { dateLabel: '3-Jan', label: 'Line 2', lineNumber: 2, isTentative: false },
      { dateLabel: '10-Jan', label: 'Line 1', lineNumber: 1, isTentative: false },
    ]);
    expect(claireRow?.matchAssignment).toEqual({
      label: 'Line 2',
      lineNumber: 2,
      isTentative: false,
    });
  });

  it('handles tentative lineups, unbucketed assigned players, unassigned matches, and missing Balls sheet', () => {
    const tentativePayload: RawSheetPayload = {
      updatedAt: '2026-12-27T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '7-Feb', '14-Feb'],
        ['', '', 'Time', '9:30 AM', '10:30 AM'],
        ['', '', 'Vs Team', 'Team Echo', 'Team Foxtrot'],
        ['', '', '', '', ''],
        ['Rank', 'Name', 'Location', 'Park D', 'Park E'],
        ['3.5', 'Maya Tanaka', '', 'Line 1?', ''],
        ['3.0', 'Claire Santos', '', '', '?'],
        ['', '', '', '', ''],
        ['3.5', 'Daniel Cho', '', 'Line 1?', ''],
        ['4.0', 'Alex Rivera', '', 'Playing', ''],
      ],
      backgrounds: Array.from({ length: 11 }, () => Array(5).fill('#ffffff')),
      balls: null,
    };

    const schedule = parseSchedulePayload(tentativePayload, new Date('2026-12-27T20:00:00Z'));

    const feb7Data = buildMatchDayExportData(schedule, schedule.matches[0], 'Dec 27, 2026');
    expect(feb7Data.lines[0].isTentative).toBe(true);
    expect(feb7Data.lines[0].displayLabel).toBe('Line 1?');
    expect(feb7Data.lines[0].courtBallsOnHand).toBeNull();
    expect(feb7Data.unbucketedAssigned).toHaveLength(1);
    expect(feb7Data.unbucketedAssigned[0].player.name).toBe('Alex Rivera');
    expect(feb7Data.questionablePlayers).toEqual([]);
    expect(feb7Data.balls.hasBallsSheet).toBe(false);
    expect(feb7Data.balls.hasBallsData).toBe(false);

    const feb14Data = buildMatchDayExportData(schedule, schedule.matches[1], 'Dec 27, 2026');
    expect(feb14Data.hasAssignedLineup).toBe(false);
    expect(feb14Data.questionablePlayers.map((p) => p.player.name)).toEqual(['Claire Santos']);
    expect(feb14Data.availableWomen).toHaveLength(1);
    expect(feb14Data.availableMen).toHaveLength(2);
  });

  it('builds readable PNG filenames for single matches, BYEs, and multi-week ranges', () => {
    const schedule = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-27T20:00:00Z')
    );
    expect(buildMatchDayFilename(schedule, schedule.matches[0])).toBe(
      'match-day-2027-01-03-vs-team-alpha.png'
    );
    const byeMatch = schedule.matches.find((m) => m.isBye)!;
    expect(buildMatchDayFilename(schedule, byeMatch)).toBe('match-day-2027-01-24.png');
    expect(buildMatchDayFilename(schedule, [schedule.matches[0], schedule.matches[1]])).toBe(
      'match-day-2027-01-03-to-2027-01-10-2wks.png'
    );
  });

  it('renders a 2x Canvas PNG and triggers download with the expected filename', async () => {
    const schedule = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-27T20:00:00Z')
    );
    const jan3 = schedule.matches[0];
    const data = buildMatchDayExportData(schedule, jan3, 'Dec 27, 2026');
    const { ctx, fillTextCalls } = createMockCanvas2dContext();

    const realCreateElement = document.createElement.bind(document);
    let capturedDownload: string | null = null;
    const clickSpy = vi.fn();

    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = realCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        const canvas = el as HTMLCanvasElement;
        vi.spyOn(canvas, 'getContext').mockReturnValue(ctx);
        vi.spyOn(canvas, 'toBlob').mockImplementation((callback) => {
          callback(new Blob(['fake-png'], { type: 'image/png' }));
        });
      } else if (tagName.toLowerCase() === 'a') {
        const anchor = el as HTMLAnchorElement;
        vi.spyOn(anchor, 'click').mockImplementation(() => {
          capturedDownload = anchor.download;
          clickSpy();
        });
      }
      return el;
    });

    const createObjectUrlSpy = vi.fn(() => 'blob:mock-match-day-png');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectUrlSpy,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectUrlSpy,
    });

    const rendered = renderMatchDayCanvas(data);
    expect(rendered.width).toBe(1720);
    expect(rendered.height).toBeGreaterThan(600);
    expect(fillTextCalls.some((t) => t.includes('Team Alpha'))).toBe(true);
    expect(fillTextCalls.some((t) => t.includes('BALL DISTRIBUTION'))).toBe(true);
    expect(fillTextCalls.some((t) => t.includes('Maya Tanaka'))).toBe(true);

    const filename = await downloadMatchDayPng(schedule, jan3, 'Dec 27, 2026');
    expect(filename).toBe('match-day-2027-01-03-vs-team-alpha.png');
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(capturedDownload).toBe('match-day-2027-01-03-vs-team-alpha.png');
  });

  it('renders multi-week Canvas PNG with both opponents and taller height', () => {
    const schedule = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-27T20:00:00Z')
    );
    const oneWeekData = buildMatchDayExportData(schedule, [schedule.matches[0]], 'Dec 27, 2026');
    const twoWeekData = buildMatchDayExportData(
      schedule,
      [schedule.matches[0], schedule.matches[1]],
      'Dec 27, 2026'
    );

    const { ctx: ctx1 } = createMockCanvas2dContext();
    const { ctx: ctx2, fillTextCalls: calls2 } = createMockCanvas2dContext();
    const realCreateElement = document.createElement.bind(document);
    let idx = 0;

    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = realCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        const chosen = idx === 0 ? ctx1 : ctx2;
        idx += 1;
        vi.spyOn(el as HTMLCanvasElement, 'getContext').mockReturnValue(chosen);
      }
      return el;
    });

    const singleCanvas = renderMatchDayCanvas(oneWeekData);
    const multiCanvas = renderMatchDayCanvas(twoWeekData);

    expect(multiCanvas.width).toBe(1720);
    expect(multiCanvas.height).toBeGreaterThan(singleCanvas.height);
    expect(calls2.some((t) => t.includes('Team Alpha'))).toBe(true);
    expect(calls2.some((t) => t.includes('Team Beta'))).toBe(true);
    expect(calls2.some((t) => t === 'Playing')).toBe(true);
    expect(calls2.some((t) => t.includes('3-Jan L2, 10-Jan L1'))).toBe(true);
  });
});
