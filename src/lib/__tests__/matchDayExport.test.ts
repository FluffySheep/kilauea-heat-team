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
    arc: vi.fn(),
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

function makeHomeAwaySchedulePayload(): RawSheetPayload {
  return {
    ...TEST_SCHEDULE_PAYLOAD,
    rows: TEST_SCHEDULE_PAYLOAD.rows.map((row, rIdx) => {
      if (rIdx === 5) {
        return row.map((cell, cIdx) => {
          if (cIdx === 3) return 'Park A (Home)';
          if (cIdx === 4) return 'Park B (Away)';
          return cell;
        });
      }
      return row;
    }),
  };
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

    const afterJan17 = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2027-01-19T20:00:00Z')
    );
    expect(getNextUpcomingMatch(afterJan17)?.dateLabel).toBe('31-Jan');
    expect(getNextUpcomingMatch(afterJan17)?.vsTeam).toBe('Team Delta');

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

  it('builds Home/Away ball provider assignments and useBallsDates across single and multiple weeks', () => {
    const schedule = parseSchedulePayload(
      makeHomeAwaySchedulePayload(),
      new Date('2026-12-27T20:00:00Z')
    );
    const twoWeeks = getUpcomingMatches(schedule, 2);
    const data = buildMatchDayExportData(schedule, twoWeeks, 'Dec 27, 2026');

    expect(data.matches).toHaveLength(2);
    // 3-Jan is Home -> providers assigned
    expect(data.matches[0].ballPlan.ballPolicy).toBe('home');
    expect(data.matches[0].lines[0].ballProviderName).toBe('Daniel Cho');
    expect(data.matches[0].lines[1].ballProviderName).toBe('Alex Rivera');
    expect(data.matches[0].lines[2].needsBalls).toBe(true);

    // 10-Jan is Away -> NO providers assigned
    expect(data.matches[1].ballPlan.ballPolicy).toBe('away');
    expect(data.matches[1].ballPlan.providers).toEqual([]);
    expect(data.matches[1].lines.every((l) => l.ballProviderId === null)).toBe(true);

    const danielBallRow = data.balls.sections[1].rows.find((r) => r.name === 'Daniel Cho');
    expect(danielBallRow?.useBallsDates).toEqual(['3-Jan']);
    const devon = data.availableMen.find((m) => m.player.name === 'Devon Brooks');
    expect(devon?.balls?.name).toBe('Devon Brooks');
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
        ['Rank', 'Name', 'Location', 'Park D (Home)', 'Park E (Away)'],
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
    expect(feb7Data.unbucketedAssigned).toHaveLength(1);
    expect(feb7Data.unbucketedAssigned[0].player.name).toBe('Alex Rivera');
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

  it('renders simplified 2x Canvas PNG with TEAM BALLS LEFT, omits activity/reserve clutter, and triggers download', async () => {
    const schedule = parseSchedulePayload(
      makeHomeAwaySchedulePayload(),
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
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectUrlSpy,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });

    const rendered = renderMatchDayCanvas(data);
    expect(rendered.width).toBe(1720);
    expect(rendered.height).toBeGreaterThan(400);
    expect(fillTextCalls.some((t) => t.includes('Team Alpha'))).toBe(true);
    expect(fillTextCalls.some((t) => t.includes('Use balls'))).toBe(true);
    expect(fillTextCalls.some((t) => t === 'TEAM BALLS LEFT')).toBe(true);
    expect(fillTextCalls.some((t) => t.includes('Maya Tanaka'))).toBe(true);
    expect(fillTextCalls.some((t) => t.includes('RECENT BALL ACTIVITY'))).toBe(false);
    expect(fillTextCalls.some((t) => t.includes('CAPTAIN RESERVE'))).toBe(false);

    const filename = await downloadMatchDayPng(schedule, jan3, 'Dec 27, 2026');
    expect(filename).toBe('match-day-2027-01-03-vs-team-alpha-list.png');
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(capturedDownload).toBe('match-day-2027-01-03-vs-team-alpha-list.png');
  });

  it('renders multi-week Home & Away Canvas PNG with Away do-not-use-balls notice and taller height', () => {
    const schedule = parseSchedulePayload(
      makeHomeAwaySchedulePayload(),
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
    expect(calls2.some((t) => t.includes('do not use our balls'))).toBe(true);
    expect(calls2.some((t) => t === 'TEAM BALLS LEFT')).toBe(true);
    expect(calls2.some((t) => t.includes('RECENT BALL ACTIVITY'))).toBe(false);
    expect(calls2.some((t) => t.includes('CAPTAIN RESERVE'))).toBe(false);
  });

  it('includes layout suffix in buildMatchDayFilename and renders grid and both canvases', () => {
    const schedule = parseSchedulePayload(
      makeHomeAwaySchedulePayload(),
      new Date('2026-12-27T20:00:00Z')
    );
    const twoMatches = [schedule.matches[0], schedule.matches[1]];

    expect(buildMatchDayFilename(schedule, schedule.matches[0], 'grid')).toBe(
      'match-day-2027-01-03-vs-team-alpha-grid.png'
    );
    expect(buildMatchDayFilename(schedule, twoMatches, 'both')).toBe(
      'match-day-2027-01-03-to-2027-01-10-2wks-both.png'
    );

    const twoWeekData = buildMatchDayExportData(schedule, twoMatches, 'Dec 27, 2026');
    const { ctx: gridCtx, fillTextCalls: gridCalls } = createMockCanvas2dContext();
    const { ctx: bothCtx, fillTextCalls: bothCalls } = createMockCanvas2dContext();
    const realCreateElement = document.createElement.bind(document);
    let idx = 0;

    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = realCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        const chosen = idx === 0 ? gridCtx : bothCtx;
        idx += 1;
        vi.spyOn(el as HTMLCanvasElement, 'getContext').mockReturnValue(chosen);
      }
      return el;
    });

    const gridCanvas = renderMatchDayCanvas(twoWeekData, 'grid');
    const bothCanvas = renderMatchDayCanvas(twoWeekData, 'both');

    expect(bothCanvas.height).toBeGreaterThan(gridCanvas.height);
    expect(gridCalls).toContain('Rank');
    expect(gridCalls).toContain('Name');
    expect(gridCalls).toContain('Date');
    expect(gridCalls).toContain('Time');
    expect(gridCalls).toContain('Vs Team');
    expect(gridCalls).toContain('Location');
    expect(gridCalls).toContain('Balls');
    expect(gridCalls).toContain('GAMES');
    expect(gridCalls).not.toContain('1st Half');
    expect(gridCalls).not.toContain('2nd Half');
    expect(gridCalls).not.toContain('Total');
    expect(gridCalls).toContain('TEAM BALLS LEFT');
    expect(bothCalls).toContain('Rank');
    expect(bothCalls).toContain('GAMES');
    expect(bothCalls.some((t) => t.includes('Team Alpha'))).toBe(true);
    expect(bothCalls).toContain('TEAM BALLS LEFT');
  });

  it('includes intervening BYE columns in gridMatches and PNG grid without adding them to matches', () => {
    const schedule = parseSchedulePayload(
      makeHomeAwaySchedulePayload(),
      new Date('2026-12-27T20:00:00Z')
    );
    const fourWeeks = getUpcomingMatches(schedule, 4);
    expect(fourWeeks.map((m) => m.dateLabel)).toEqual([
      '3-Jan',
      '10-Jan',
      '17-Jan',
      '31-Jan',
    ]);

    const data = buildMatchDayExportData(schedule, fourWeeks, 'Dec 27, 2026');
    expect(data.matches.map((m) => m.match.dateLabel)).toEqual([
      '3-Jan',
      '10-Jan',
      '17-Jan',
      '31-Jan',
    ]);
    expect(data.gridMatches.map((m) => m.match.dateLabel)).toEqual([
      '3-Jan',
      '10-Jan',
      '17-Jan',
      '24-Jan',
      '31-Jan',
    ]);

    const { ctx, fillTextCalls } = createMockCanvas2dContext();
    const realCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = realCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        vi.spyOn(el as HTMLCanvasElement, 'getContext').mockReturnValue(ctx);
      }
      return el;
    });

    renderMatchDayCanvas(data, 'grid');
    expect(fillTextCalls).toContain('24-Jan');
    expect(fillTextCalls).toContain('BYE');
  });

  it('sets hasCourts and renders court numbers in both grid and list PNG layouts', () => {
    const withCourtsPayload: RawSheetPayload = {
      updatedAt: '2026-12-29T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan', '10-Jan'],
        ['', '', 'Time', '9:30 AM', '8:00 AM'],
        ['', '', 'Vs Team', 'Team Alpha', 'Team Beta'],
        ['', '', '', '', ''],
        ['', '', 'Location', 'Park A (Home)', 'Park B (Away)'],
        ['Rank', 'Name', '1H / 2H (Tot)\nCourts', '8, 9, 10', '2, 3, 4'],
        ['3.5', 'Maya Tanaka', '', 'Line 1', ''],
        ['', '', '', '', ''],
        ['3.5', 'Daniel Cho', '', 'Line 1', ''],
      ],
      backgrounds: [
        Array(5).fill('#ffffff'),
        Array(5).fill('#ffffff'),
        Array(5).fill('#ffffff'),
        Array(5).fill('#ffffff'),
        Array(5).fill('#ffffff'),
        ['#ffffff', '#ffffff', '#ffffff', '#e6f3f8', '#e6f3f8'],
        ['#b6dde8', '#b6dde8', '#b6dde8', '#b6dde8', '#fff2cc'],
        Array(5).fill('#ffffff'),
        Array(5).fill('#f2dbdb'),
        Array(5).fill('#ffffff'),
      ],
      balls: null,
    };
    const schedule = parseSchedulePayload(withCourtsPayload, new Date('2026-12-27T20:00:00Z'));
    const data = buildMatchDayExportData(schedule, schedule.matches, 'Dec 29, 2026');
    expect(data.hasCourts).toBe(true);

    const { ctx: gridCtx, fillTextCalls: gridCalls } = createMockCanvas2dContext();
    const { ctx: listCtx, fillTextCalls: listCalls } = createMockCanvas2dContext();
    const realCreateElement = document.createElement.bind(document);
    let idx = 0;
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = realCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        const chosen = idx === 0 ? gridCtx : listCtx;
        idx += 1;
        vi.spyOn(el as HTMLCanvasElement, 'getContext').mockReturnValue(chosen);
      }
      return el;
    });

    renderMatchDayCanvas(data, 'grid');
    renderMatchDayCanvas(data, 'list');

    expect(gridCalls).toContain('Courts');
    expect(gridCalls).toContain('8, 9, 10');
    expect(gridCalls).toContain('2, 3, 4');
    expect(listCalls).toContain('Cts 8, 9, 10');
    expect(listCalls).toContain('Cts 2, 3, 4');
  });
});
