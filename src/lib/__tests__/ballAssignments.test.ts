import { describe, expect, it } from 'vitest';
import { computeScheduleBallPlan, getFirstName, normalizePlayerKey } from '../ballAssignments';
import { parseSchedulePayload } from '../sheetParser';
import type { RawSheetPayload } from '../../types/schedule';

function buildHomeAwayPayload(rowsOverride?: {
  locations?: string[];
  mayaBalls?: number;
  danielBalls?: number;
  claireBalls?: number;
  alexBalls?: number;
  chloeBalls?: number;
  kaiBalls?: number;
}): RawSheetPayload {
  const locations = rowsOverride?.locations ?? [
    'Park A (Home)',
    'Park B (Away)',
    'Park C (Home)',
  ];
  return {
    updatedAt: '2026-12-27T18:00:00Z',
    timeZone: 'Pacific/Honolulu',
    sheetName: 'Schedule',
    rows: [
      ['Sample 7.0 Mixed 18+ 2027'],
      ['Captain', 'Alex Rivera', 'Date', '3-Jan', '10-Jan', '17-Jan'],
      ['', '', 'Time', '9:00 AM', '11:00 AM', '9:00 AM'],
      ['', '', 'Vs Team', 'Team Alpha', 'Team Beta', 'Team Gamma'],
      ['', '', '', '', '', ''],
      ['Rank', 'Name', 'Location', ...locations],
      ['3.5', 'Maya Tanaka', '', 'Line 1', 'Line 1', 'Line 1'],
      ['3.0', 'Claire Santos', '', 'Line 2', 'Line 2', 'Line 2'],
      ['3.5', 'Chloe Bennett', '', 'Line 3', 'Line 3', 'Line 3'],
      ['', '', '', '', '', ''],
      ['3.5', 'Daniel Cho', '', 'Line 1', 'Line 1', 'Line 1'],
      ['4.0', 'Alex Rivera', '', 'Line 2', 'Line 2', 'Line 2'],
      ['3.5', 'Kai Nakamura', '', 'Line 3', 'Line 3', 'Line 3'],
    ],
    backgrounds: Array.from({ length: 13 }, () => Array(6).fill('#ffffff')),
    balls: {
      sheetName: 'Balls',
      rows: [
        ['Target / Player', '2'],
        ['Group', 'Rank', 'Name', 'Distributed', 'Used', 'On Hand', 'Status'],
        ['Women', '3.5', 'Maya Tanaka', String(rowsOverride?.mayaBalls ?? 2), '0', String(rowsOverride?.mayaBalls ?? 2), 'Stocked'],
        ['Women', '3.0', 'Claire Santos', String(rowsOverride?.claireBalls ?? 1), '0', String(rowsOverride?.claireBalls ?? 1), 'Low'],
        ['Women', '3.5', 'Chloe Bennett', String(rowsOverride?.chloeBalls ?? 0), '0', String(rowsOverride?.chloeBalls ?? 0), 'Not Issued'],
        ['Men', '3.5', 'Daniel Cho', String(rowsOverride?.danielBalls ?? 1), '0', String(rowsOverride?.danielBalls ?? 1), 'Low'],
        ['Men', '4.0', 'Alex Rivera', String(rowsOverride?.alexBalls ?? 1), '0', String(rowsOverride?.alexBalls ?? 1), 'Low'],
        ['Men', '3.5', 'Kai Nakamura', String(rowsOverride?.kaiBalls ?? 0), '0', String(rowsOverride?.kaiBalls ?? 0), 'Not Issued'],
        ['Total', '', '6 players', '5', '0', '5', '4 holding balls'],
      ],
    },
  };
}

describe('ballAssignments', () => {
  it('normalizes player keys and extracts first names', () => {
    expect(normalizePlayerKey('  Devon   Brooks ')).toBe('devon brooks');
    expect(getFirstName('Maya Tanaka')).toBe('Maya');
  });

  it('picks the partner with higher onHand balls on Home games, skips Away games, projects across matches, and flags courts needing balls', () => {
    const schedule = parseSchedulePayload(
      buildHomeAwayPayload({
        mayaBalls: 2,
        danielBalls: 1,
        claireBalls: 1,
        alexBalls: 1,
        chloeBalls: 0,
        kaiBalls: 0,
      }),
      new Date('2026-12-27T20:00:00Z')
    );

    const plan = computeScheduleBallPlan(schedule);
    expect(plan.hasBallsData).toBe(true);
    expect(plan.hasHomeOrAway).toBe(true);

    // 3-Jan (Home):
    // Line 1: Maya (2) > Daniel (1) -> Maya uses (2 -> 1)
    // Line 2: Alex (1) vs Claire (1) -> tie-break alphabetical Alex Rivera (1 -> 0)
    // Line 3: Chloe (0) & Kai (0) -> needsBalls
    const jan3 = plan.byMatchCol[schedule.matches[0].colIndex];
    expect(jan3.ballPolicy).toBe('home');
    expect(jan3.courts['line-1'].providerName).toBe('Maya Tanaka');
    expect(jan3.courts['line-1'].ballsBefore).toBe(2);
    expect(jan3.courts['line-1'].ballsAfter).toBe(1);
    expect(jan3.courts['line-2'].providerName).toBe('Alex Rivera');
    expect(jan3.courts['line-2'].ballsBefore).toBe(1);
    expect(jan3.courts['line-2'].ballsAfter).toBe(0);
    expect(jan3.courts['line-3'].needsBalls).toBe(true);
    expect(jan3.courtsNeedingBalls).toEqual(['Line 3']);

    // 10-Jan (Away): NO providers assigned and NO decrement to projected balls!
    const jan10 = plan.byMatchCol[schedule.matches[1].colIndex];
    expect(jan10.ballPolicy).toBe('away');
    expect(jan10.providers).toEqual([]);
    expect(Object.keys(jan10.providersByPlayerId)).toHaveLength(0);
    expect(jan10.courtsNeedingBalls).toEqual([]);

    // 17-Jan (Home): Uses projected balances after 3-Jan (NOT decremented by 10-Jan Away)
    // Line 1: Maya (proj 1, onHand 2) vs Daniel (proj 1, onHand 1) -> current onHand Maya Tanaka (1 -> 0)
    // Line 2: Claire (1) vs Alex (0) -> Claire Santos (1 -> 0)
    // Line 3: Chloe (0) & Kai (0) -> needsBalls
    const jan17 = plan.byMatchCol[schedule.matches[2].colIndex];
    expect(jan17.ballPolicy).toBe('home');
    expect(jan17.courts['line-1'].providerName).toBe('Maya Tanaka');
    expect(jan17.courts['line-1'].ballsBefore).toBe(1);
    expect(jan17.courts['line-1'].ballsAfter).toBe(0);
    expect(jan17.courts['line-2'].providerName).toBe('Claire Santos');
    expect(jan17.courts['line-3'].needsBalls).toBe(true);
    expect(jan17.courtsNeedingBalls).toEqual(['Line 3']);
  });
});
