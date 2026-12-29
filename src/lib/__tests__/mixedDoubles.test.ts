import { describe, expect, it } from 'vitest';
import {
  analyzeAssignedLineups,
  analyzeMatchPairings,
  findOptimalMixedPairings,
  inferMaxCombinedRating,
} from '../mixedDoubles';
import type { PlayerRow } from '../../types/schedule';

function makePlayer(
  id: string,
  group: 'women' | 'men',
  rank: string,
  name: string,
  cellVal = ''
): PlayerRow {
  const status =
    cellVal.toLowerCase() === 'x'
      ? 'unavailable'
      : cellVal
        ? 'assigned'
        : 'available';

  return {
    id,
    rowIndex: 0,
    group,
    rank,
    name,
    rawName: name,
    waiverStatus: 'signed',
    firstHalfMatches: status === 'assigned' ? 1 : 0,
    secondHalfMatches: 0,
    scheduledMatches: status === 'assigned' ? 1 : 0,
    cells: {
      3: {
        rawValue: cellVal,
        status,
        label: cellVal,
        bgHex: '#ffffff',
        isScheduleChange: false,
        isLineupHighlight: false,
        isTentativeLineup: status === 'assigned' && /\?$/.test(cellVal.trim()),
        isConfirmed: status === 'assigned' && /[✓✔☑✅]|\bconfirmed\b/iu.test(cellVal),
        hasWarning: status === 'assigned' && /⚠\uFE0F?/u.test(cellVal),
      },
    },
  };
}

describe('mixedDoubles', () => {
  it('extracts combined NTRP limit from team title', () => {
    expect(inferMaxCombinedRating('Kilauea Heat 7.0 Mixed 18+ 2027')).toBe(7.0);
    expect(inferMaxCombinedRating('Honolulu 8.0 Mixed')).toBe(8.0);
    expect(inferMaxCombinedRating('Team Schedule')).toBe(7.0);
  });

  it('pairs tightest valid partners first so maximum pairs are formed (3.5+3.5 and 3.0+4.0)', () => {
    const women = [
      makePlayer('w1', 'women', '3.0', 'W 3.0'),
      makePlayer('w2', 'women', '3.5', 'W 3.5'),
    ];
    const men = [
      makePlayer('m1', 'men', '3.5', 'M 3.5'),
      makePlayer('m2', 'men', '4.0', 'M 4.0'),
    ];

    const pairs = findOptimalMixedPairings(women, men, 7.0);
    expect(pairs).toHaveLength(2);
    expect(pairs.every((p) => p.combinedRating === 7.0)).toBe(true);
  });

  it('detects 7.0 rating crunch even when 3+ women and 3+ men are available', () => {
    const players: PlayerRow[] = [
      makePlayer('w1', 'women', '3.5', 'W1'),
      makePlayer('w2', 'women', '3.5', 'W2'),
      makePlayer('w3', 'women', '3.5', 'W3'),
      makePlayer('m1', 'men', '4.0', 'M1'),
      makePlayer('m2', 'men', '4.0', 'M2'),
      makePlayer('m3', 'men', '4.0', 'M3'),
      makePlayer('m4', 'men', '3.5', 'M4'),
    ];

    const analysis = analyzeMatchPairings(players, 3, 7.0, 3);
    expect(analysis.maxLegalLines).toBe(1);
    expect(analysis.canFieldFullMatch).toBe(false);
    expect(analysis.shortfallReason).toContain('Only 1 of 3 legal ≤ 7.0 pairs');
  });

  it('validates legal <= 7.0 mixed lines and flags over-7.0 or incomplete lines', () => {
    const players: PlayerRow[] = [
      makePlayer('w1', 'women', '3.5', 'W1', 'Line 1'),
      makePlayer('m1', 'men', '3.5', 'M1', '1'),
      makePlayer('w2', 'women', '3.5', 'W2', 'Line 2'),
      makePlayer('m2', 'men', '4.0', 'M2', 'Line 2'),
      makePlayer('w3', 'women', '3.0', 'W3', 'Line 3'),
    ];

    const lines = analyzeAssignedLineups(players, 3, 7.0);
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatchObject({ lineLabel: 'Line 1', combinedRating: 7.0, isValid: true });
    expect(lines[1]).toMatchObject({ lineLabel: 'Line 2', combinedRating: 7.5, isValid: false });
    expect(lines[1].issue).toContain('7.5 exceeds 7.0');
    expect(lines[2]).toMatchObject({ lineLabel: 'Line 3', isValid: false, issue: 'Needs a male partner' });
  });

  it('recognizes tentative lineup labels (Line 1?, Line 2?, Line 3?) as valid <= 7.0 pairs', () => {
    const players: PlayerRow[] = [
      makePlayer('w1', 'women', '3.0', 'W1', 'Line 1?'),
      makePlayer('m1', 'men', '4.0', 'M1', 'Line 1?'),
      makePlayer('w2', 'women', '3.5', 'W2', 'Line 2?'),
      makePlayer('m2', 'men', '3.5', 'M2', 'Line 2?'),
      makePlayer('w3', 'women', '3.5', 'W3', 'Line 3?'),
      makePlayer('m3', 'men', '3.0', 'M3', 'Line 3?'),
    ];

    const lines = analyzeAssignedLineups(players, 3, 7.0);
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatchObject({ lineLabel: 'Line 1', combinedRating: 7.0, isValid: true });
    expect(lines[1]).toMatchObject({ lineLabel: 'Line 2', combinedRating: 7.0, isValid: true });
    expect(lines[2]).toMatchObject({ lineLabel: 'Line 3', combinedRating: 6.5, isValid: true });
  });

  it('pairs confirmed lineup cells (Line 1 ✓) with unmarked partners identically to Line 1', () => {
    const players: PlayerRow[] = [
      makePlayer('w1', 'women', '3.0', 'W1', 'Line 1'),
      makePlayer('m1', 'men', '4.0', 'M1', 'Line 1 ✓'),
      makePlayer('w2', 'women', '3.5', 'W2', 'Line 2 ✅'),
      makePlayer('m2', 'men', '3.5', 'M2', 'Line 2 (confirmed)'),
    ];

    const lines = analyzeAssignedLineups(players, 3, 7.0);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ lineLabel: 'Line 1', combinedRating: 7.0, isValid: true });
    expect(lines[1]).toMatchObject({ lineLabel: 'Line 2', combinedRating: 7.0, isValid: true });
  });

  it('buckets warning-marked lineup cells (Line 3? ⚠️) cleanly into Line 3 with valid rating', () => {
    const players: PlayerRow[] = [
      makePlayer('w1', 'women', '3.5', 'W1', 'Line 3? ⚠️'),
      makePlayer('m1', 'men', '3.5', 'M1', 'Line 3?'),
    ];

    const analysis = analyzeMatchPairings(players, 3, 7.0, 3);
    expect(analysis.hasAssignedLineup).toBe(true);
    expect(analysis.assignedValidCount).toBe(1);
    expect(analysis.assignedHasErrors).toBe(false);
    expect(analysis.assignedLines[0]).toMatchObject({
      lineLabel: 'Line 3',
      combinedRating: 7.0,
      isValid: true,
    });
  });
});
