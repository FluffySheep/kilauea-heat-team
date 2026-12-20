import { describe, expect, it } from 'vitest';
import {
  analyzeAssignedLineups,
  analyzeMatchPairings,
  findOptimalMixedPairings,
  getTeamRatingBreakdown,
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
    cells: {
      3: {
        rawValue: cellVal,
        status,
        label: cellVal,
        bgHex: '#ffffff',
        isScheduleChange: false,
        isLineupHighlight: false,
      },
    },
  };
}

describe('inferMaxCombinedRating', () => {
  it('extracts combined NTRP limit from team title', () => {
    expect(inferMaxCombinedRating('Kilauea Heat 7.0 Mixed 18+ 2027')).toBe(7.0);
    expect(inferMaxCombinedRating('Honolulu 8.0 Mixed')).toBe(8.0);
    expect(inferMaxCombinedRating('No Rating Title')).toBe(7.0);
  });
});

describe('findOptimalMixedPairings', () => {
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
    // 3 women all 3.5, 4 men (three 4.0s and only one 3.5) -> only 1 legal <= 7.0 pair!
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
    expect(analysis.availableWomen).toHaveLength(3);
    expect(analysis.availableMen).toHaveLength(4);
    expect(analysis.maxLegalLines).toBe(1);
    expect(analysis.canFieldFullMatch).toBe(false);
    expect(analysis.shortfallReason).toContain('only 1 of 3 legal mixed pairs');
  });

  it('confirms 3/3 lines ready when full 5W/6M roster is available', () => {
    const players: PlayerRow[] = [
      makePlayer('w1', 'women', '3.5', 'W1'),
      makePlayer('w2', 'women', '3.0', 'W2'),
      makePlayer('w3', 'women', '3.0', 'W3'),
      makePlayer('w4', 'women', '3.5', 'W4'),
      makePlayer('w5', 'women', '3.5', 'W5'),
      makePlayer('m1', 'men', '3.5', 'M1'),
      makePlayer('m2', 'men', '3.0', 'M2'),
      makePlayer('m3', 'men', '4.0', 'M3'),
      makePlayer('m4', 'men', '4.0', 'M4'),
      makePlayer('m5', 'men', '4.0', 'M5'),
      makePlayer('m6', 'men', '3.5', 'M6'),
    ];

    const analysis = analyzeMatchPairings(players, 3, 7.0, 3);
    expect(analysis.maxLegalLines).toBe(5);
    expect(analysis.canFieldFullMatch).toBe(true);
    expect(analysis.shortfallReason).toBeNull();
  });
});

describe('analyzeAssignedLineups', () => {
  it('validates legal <= 7.0 mixed lines and flags over-7.0 or incomplete lines', () => {
    const players: PlayerRow[] = [
      // Valid Line 1: 3.5W + 3.5M = 7.0
      makePlayer('w1', 'women', '3.5', 'W1', 'Line 1'),
      makePlayer('m1', 'men', '3.5', 'M1', '1'),
      // Invalid Line 2: 3.5W + 4.0M = 7.5 > 7.0
      makePlayer('w2', 'women', '3.5', 'W2', 'Line 2'),
      makePlayer('m2', 'men', '4.0', 'M2', 'Line 2'),
      // Incomplete Line 3: 3.0W only
      makePlayer('w3', 'women', '3.0', 'W3', 'Line 3'),
    ];

    const lines = analyzeAssignedLineups(players, 3, 7.0);
    expect(lines).toHaveLength(3);

    expect(lines[0]).toMatchObject({
      lineLabel: 'Line 1',
      combinedRating: 7.0,
      isValid: true,
      issue: null,
    });
    expect(lines[1]).toMatchObject({
      lineLabel: 'Line 2',
      combinedRating: 7.5,
      isMixedPair: true,
      isRatingValid: false,
      isValid: false,
    });
    expect(lines[1].issue).toContain('7.5 exceeds 7.0');
    expect(lines[2]).toMatchObject({
      lineLabel: 'Line 3',
      isMixedPair: false,
      isValid: false,
      issue: 'Needs a male partner',
    });
  });
});

describe('getTeamRatingBreakdown', () => {
  it('computes rating breakdown and key 7.0 pairing constraints', () => {
    const players: PlayerRow[] = [
      makePlayer('w1', 'women', '3.5', 'W1'),
      makePlayer('w2', 'women', '3.0', 'W2'),
      makePlayer('m1', 'men', '4.0', 'M1'),
      makePlayer('m2', 'men', '3.5', 'M2'),
    ];

    const breakdown = getTeamRatingBreakdown(players, 7.0);
    expect(breakdown.compatibleCombos).toHaveLength(3);
    expect(breakdown.keyConstraints).toContain('4.0 Men (1) must pair with ≤ 3.0 Women');
    expect(breakdown.keyConstraints).toContain('3.5 Women (1) must pair with ≤ 3.5 Men');
  });
});
