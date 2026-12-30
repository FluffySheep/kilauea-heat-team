import { describe, expect, it } from 'vitest';
import {
  classifyAvailabilityCell,
  formatCourtsLabel,
  getMatchAvailabilitySummary,
  getMatchConfirmationSummary,
  getVisibleScheduleMatches,
  isGreenHighlight,
  isYellowHighlight,
  parseBallsSheet,
  parseMatchVenueType,
  parseSchedulePayload,
  parseWaiverAndName,
  parseWaiversSheet,
} from '../sheetParser';
import { TEST_SCHEDULE_PAYLOAD } from '../../test/fixtures';

describe('isYellowHighlight', () => {
  it('detects Google Sheets yellow highlight swatches', () => {
    expect(isYellowHighlight('#ffff00')).toBe(true);
    expect(isYellowHighlight('#FFF2CC')).toBe(true);
    expect(isYellowHighlight('#ffe599')).toBe(true);
    expect(isYellowHighlight('#ffd966')).toBe(true);
    expect(isYellowHighlight('#f1c232')).toBe(true);
  });

  it('rejects white, structural rose, structural light blue, and green fills', () => {
    expect(isYellowHighlight('#ffffff')).toBe(false);
    expect(isYellowHighlight('#f2dbdb')).toBe(false);
    expect(isYellowHighlight('#b6dde8')).toBe(false);
    expect(isYellowHighlight('#d9ead3')).toBe(false);
    expect(isYellowHighlight('#D1FAE5')).toBe(false);
    expect(isYellowHighlight('#DBEAFE')).toBe(false);
    expect(isYellowHighlight('#EDE9FE')).toBe(false);
    expect(isYellowHighlight('')).toBe(false);
  });
});

describe('isGreenHighlight', () => {
  it('detects light green lineup fills and rejects yellow/white', () => {
    expect(isGreenHighlight('#d9ead3')).toBe(true);
    expect(isGreenHighlight('#b6d7a8')).toBe(true);
    expect(isGreenHighlight('#ffff00')).toBe(false);
    expect(isGreenHighlight('#ffffff')).toBe(false);
  });
});

describe('parseWaiverAndName', () => {
  it('handles emojis with or without spaces and trims trailing whitespace', () => {
    expect(parseWaiverAndName('❌Maya Tanaka')).toEqual({
      name: 'Maya Tanaka',
      waiverStatus: 'missing',
    });
    expect(parseWaiverAndName('✅ Devon Brooks ')).toEqual({
      name: 'Devon Brooks',
      waiverStatus: 'signed',
    });
    expect(parseWaiverAndName('Plain Name')).toEqual({
      name: 'Plain Name',
      waiverStatus: 'unknown',
    });
  });
});

describe('classifyAvailabilityCell', () => {
  it('classifies empty, X, tentative, and lineup values accurately', () => {
    expect(classifyAvailabilityCell('', '#ffffff').status).toBe('available');
    expect(classifyAvailabilityCell('X', '#ffffff').status).toBe('unavailable');
    expect(classifyAvailabilityCell('x - travel', '#ffffff').status).toBe('unavailable');
    expect(classifyAvailabilityCell('?', '#ffffff').status).toBe('tentative');
    expect(classifyAvailabilityCell('Line 1', '#ffffff')).toMatchObject({
      status: 'assigned',
      label: 'Line 1',
      isScheduleChange: false,
    });
    expect(classifyAvailabilityCell('Line 2', '#ffff00')).toMatchObject({
      status: 'assigned',
      isScheduleChange: true,
    });
  });

  it('simplifies annotated ? and X cells to bare symbols while keeping rawValue and Line #? intact', () => {
    const tentativeCases = [
      '? ⚠️ 6.0 8am',
      '? (6.0 8am)',
      '? ⚠️ 6.0 9:30',
      '? (17 or 24)',
      '? (if needed)',
      '? (1 of 2)',
      'if needed',
      'maybe',
      'TBD',
    ];
    for (const raw of tentativeCases) {
      expect(classifyAvailabilityCell(raw, '#ffffff')).toMatchObject({
        rawValue: raw.trim(),
        status: 'tentative',
        label: '?',
        isTentativeLineup: false,
      });
    }

    const unavailableCases = ['X (6.0 Ewa)', 'x - travel', 'x', 'X'];
    for (const raw of unavailableCases) {
      expect(classifyAvailabilityCell(raw, '#ffffff')).toMatchObject({
        rawValue: raw.trim(),
        status: 'unavailable',
        label: 'X',
        isTentativeLineup: false,
      });
    }

    for (const raw of ['Line 1?', 'Line 2?', 'Line 3?']) {
      expect(classifyAvailabilityCell(raw, '#ffffff')).toMatchObject({
        rawValue: raw,
        status: 'assigned',
        label: raw.replace(/\?$/, ''),
        isTentativeLineup: true,
        isConfirmed: false,
      });
    }
  });

  it('detects confirmation markers on assigned lineups and strips them from label', () => {
    expect(classifyAvailabilityCell('Line 1 ✓', '#ffffff')).toMatchObject({
      rawValue: 'Line 1 ✓',
      status: 'assigned',
      label: 'Line 1',
      isConfirmed: true,
      isTentativeLineup: false,
    });
    expect(classifyAvailabilityCell('Line 2 ✅', '#ffffff')).toMatchObject({
      rawValue: 'Line 2 ✅',
      status: 'assigned',
      label: 'Line 2',
      isConfirmed: true,
      isTentativeLineup: false,
    });
    expect(classifyAvailabilityCell('Line 3 (confirmed)', '#ffffff')).toMatchObject({
      rawValue: 'Line 3 (confirmed)',
      status: 'assigned',
      label: 'Line 3',
      isConfirmed: true,
      isTentativeLineup: false,
    });
    expect(classifyAvailabilityCell('Line 1', '#ffffff')).toMatchObject({
      status: 'assigned',
      label: 'Line 1',
      isConfirmed: false,
      hasWarning: false,
    });
    expect(classifyAvailabilityCell('X', '#ffffff').isConfirmed).toBe(false);
  });

  it('detects warning markers on assigned lineups and strips them from label', () => {
    expect(classifyAvailabilityCell('Line 3? ⚠️', '#ffffff')).toMatchObject({
      rawValue: 'Line 3? ⚠️',
      status: 'assigned',
      label: 'Line 3',
      isTentativeLineup: true,
      isConfirmed: false,
      hasWarning: true,
    });
    expect(classifyAvailabilityCell('Line 2 ⚠', '#ffffff')).toMatchObject({
      rawValue: 'Line 2 ⚠',
      status: 'assigned',
      label: 'Line 2',
      isTentativeLineup: false,
      isConfirmed: false,
      hasWarning: true,
    });
    expect(classifyAvailabilityCell('Line 1', '#ffffff').hasWarning).toBe(false);
  });
});

describe('getMatchConfirmationSummary', () => {
  it('computes partial, all-confirmed, and empty confirmation summaries', () => {
    const partialPayload = {
      ...TEST_SCHEDULE_PAYLOAD,
      rows: TEST_SCHEDULE_PAYLOAD.rows.map((row, rIdx) => {
        if (rIdx === 12) return row.map((c, cIdx) => (cIdx === 3 ? 'Line 1 ✓' : c));
        if (rIdx === 17) return row.map((c, cIdx) => (cIdx === 3 ? 'Line 3 ✓' : c));
        return row;
      }),
    };
    const partial = parseSchedulePayload(partialPayload, new Date('2026-12-19T20:00:00Z'));
    const wk1 = getMatchConfirmationSummary(partial.players, partial.matches[0].colIndex);
    expect(wk1.totalAssigned).toBe(6);
    expect(wk1.confirmedCount).toBe(2);
    expect(wk1.pendingCount).toBe(4);
    expect(wk1.allConfirmed).toBe(false);
    expect(wk1.confirmed.map((p) => p.name)).toEqual(['Daniel Cho', 'Kai Nakamura']);

    const byeCol = partial.matches[3].colIndex;
    const byeSummary = getMatchConfirmationSummary(partial.players, byeCol);
    expect(byeSummary).toMatchObject({
      totalAssigned: 0,
      confirmedCount: 0,
      pendingCount: 0,
      allConfirmed: false,
    });

    const allConfirmedPayload = {
      ...TEST_SCHEDULE_PAYLOAD,
      rows: TEST_SCHEDULE_PAYLOAD.rows.map((row, rIdx) => {
        if (rIdx >= 6 && rIdx <= 17 && row[3]?.startsWith('Line')) {
          return row.map((c, cIdx) => (cIdx === 3 ? `${c} ✓` : c));
        }
        return row;
      }),
    };
    const allParsed = parseSchedulePayload(allConfirmedPayload, new Date('2026-12-19T20:00:00Z'));
    const allWk1 = getMatchConfirmationSummary(allParsed.players, allParsed.matches[0].colIndex);
    expect(allWk1).toMatchObject({
      totalAssigned: 6,
      confirmedCount: 6,
      pendingCount: 0,
      allConfirmed: true,
    });
  });
});

describe('parseSchedulePayload', () => {
  it('parses the 21x17 schedule structure including yellow schedule changes, groups, and legend', () => {
    const parsed = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-19T20:00:00Z')
    );

    expect(parsed.title).toContain('2027');
    expect(parsed.seasonYear).toBe(2027);
    expect(parsed.captainName).toBe('Alex Rivera');
    expect(parsed.matches).toHaveLength(14);

    // First week is Jan 3, 2027 (Sunday) and flagged as next match in Dec 2026
    expect(parsed.matches[0]).toMatchObject({
      dateLabel: '3-Jan',
      isoDate: '2027-01-03',
      weekdayLabel: 'Sun',
      isNext: true,
      isPast: false,
      hasScheduleChange: false,
    });

    // Week 2 (10-Jan) has Time and Location highlighted yellow in demo fixture
    expect(parsed.matches[1].hasScheduleChange).toBe(true);
    expect(parsed.matches[1].changedFields).toEqual(['Time', 'Location']);

    // Week 4 (24-Jan) is marked BYE
    expect(parsed.matches[3]).toMatchObject({
      isBye: true,
    });

    // Roster split: 5 women, 6 men
    const women = parsed.players.filter((p) => p.group === 'women');
    const men = parsed.players.filter((p) => p.group === 'men');
    expect(women).toHaveLength(5);
    expect(men).toHaveLength(6);

    // Roster names parsed cleanly (no waiver emojis on Schedule tab)
    expect(women[0]).toMatchObject({ name: 'Maya Tanaka', rank: '3.5' });
    expect(men[3]).toMatchObject({ name: 'Devon Brooks', rank: '4.0' });

    // Separate Waivers tab parsed cleanly
    expect(parsed.hasWaiversSheet).toBe(true);
    expect(parsed.waivers).toHaveLength(11);
    expect(parsed.waivers[0]).toMatchObject({
      group: 'women',
      name: 'Maya Tanaka',
      status: 'missing',
      statusLabel: 'Pending',
    });
    expect(parsed.waivers[1]).toMatchObject({
      group: 'women',
      name: 'Claire Santos',
      status: 'signed',
      statusLabel: 'Signed',
    });

    // Legend rows parsed cleanly
    expect(parsed.legend).toHaveLength(2);
    expect(parsed.legend[0].text).toBe('X = Not available');
    expect(parsed.legend[1]).toMatchObject({
      text: 'Yellow = Schedule change',
      isYellow: true,
    });

    // Availability counts for Week 1 (1 woman X, 1 man X)
    const wk1 = getMatchAvailabilitySummary(parsed.players, parsed.matches[0].colIndex);
    expect(wk1).toMatchObject({
      womenAvailable: 4,
      womenTotal: 5,
      menAvailable: 5,
      menTotal: 6,
      totalUnavailable: 2,
    });
  });

  it('omits phone numbers, opposing captain info, and row 0 win % even if present in raw payload', () => {
    const rawWithPrivateFields = {
      ...TEST_SCHEDULE_PAYLOAD,
      rows: TEST_SCHEDULE_PAYLOAD.rows.map((row, idx) => {
        if (idx === 0) {
          return ['Sample 7.0 Mixed 18+ 2027', '', 'Line Win%', 'L1: 55%\nL2: 45%\nL3: 54%', ...row.slice(4)];
        }
        if (idx === 2) {
          return ['Cell #', '808-555-0100', ...row.slice(2)];
        }
        if (idx === 4) {
          return ['', 'Opp. Captain', '', 'Avery Grant\n808-555-0141', ...row.slice(4)];
        }
        return row;
      }),
    };

    const parsed = parseSchedulePayload(rawWithPrivateFields, new Date('2026-12-19T20:00:00Z'));
    const serialized = JSON.stringify(parsed);
    expect(serialized).not.toContain('808-555-0100');
    expect(serialized).not.toContain('808-555-0141');
    expect(serialized).not.toContain('Avery Grant');
    expect(serialized).not.toContain('Line Win%');
    expect(serialized).not.toContain('55%');
    expect(parsed.matches[0].time).toBe('9:00 AM');
    expect(parsed.matches[0].vsTeam).toBe('Team Alpha');
  });

  it('handles sparse/empty season template (before times/opponents are entered) and extra playoff columns', () => {
    const sparse = {
      updatedAt: '2026-12-19T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Team Test 2027'],
        ['Captain', 'Pat', 'Date', '3-Jan', '10-Jan', '11-Apr'],
        ['', '', 'Time'],
        ['', '', 'Vs Team'],
        ['', ''],
        ['Rank', 'Waiver / Name', 'Location'],
        ['3.5', '✅ Player One'],
        [],
        ['4.0', '❌Player Two'],
        [],
        ['X = Not available'],
      ],
      backgrounds: [
        ['#ffffff'],
        ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#fff2cc'],
        ['#ffffff', '#ffffff'],
        [],
        [],
        ['#b6dde8', '#b6dde8', '#b6dde8'],
        ['#ffffff', '#ffffff', '#f2dbdb'],
        ['#f2dbdb'],
        ['#ffffff', '#ffffff', '#f2dbdb'],
        ['#b6dde8'],
        ['#ffffff'],
      ],
    };

    const parsed = parseSchedulePayload(sparse, new Date('2027-01-05T20:00:00Z'));
    expect(parsed.matches).toHaveLength(3);
    expect(parsed.matches[0].isPast).toBe(true);
    expect(parsed.matches[1].isNext).toBe(true);
    expect(parsed.matches[2].hasScheduleChange).toBe(true);
    expect(parsed.matches[2].changedFields).toEqual(['Date']);
    expect(parsed.players).toHaveLength(2);
    expect(parsed.players[0].group).toBe('women');
    expect(parsed.players[1].group).toBe('men');
  });

  it('parses optional Availability column in Waivers sheet and defaults to unknown when absent', () => {
    const withAvail = parseWaiversSheet(
      {
        sheetName: 'Waivers',
        rows: [
          ['Group', 'Rank', 'Name', 'Waiver', 'Availability'],
          ['Women', '3.5', 'Maya Tanaka', '❌ Pending', '❌ Pending'],
          ['Women', '3.0', 'Claire Santos', '✅ Signed', '✅ Sent'],
          ['Women', '3.0', 'Hannah Park', '✅ Signed', '⏳ Partial'],
        ],
      },
      []
    );
    expect(withAvail.hasWaiversSheet).toBe(true);
    expect(withAvail.entries).toHaveLength(3);
    expect(withAvail.entries[0]).toMatchObject({
      availabilityStatus: 'pending',
      availabilityLabel: 'Pending',
    });
    expect(withAvail.entries[1]).toMatchObject({
      availabilityStatus: 'sent',
      availabilityLabel: 'Sent',
    });
    expect(withAvail.entries[2]).toMatchObject({
      availabilityStatus: 'partial',
      availabilityLabel: 'Partial',
    });

    const withoutAvail = parseWaiversSheet(TEST_SCHEDULE_PAYLOAD.waivers, []);
    expect(withoutAvail.entries[0]).toMatchObject({
      availabilityStatus: 'unknown',
      availabilityLabel: '',
    });
  });

  it('parses ? = Questionable into legend', () => {
    const withLegend = {
      ...TEST_SCHEDULE_PAYLOAD,
      rows: [
        ...TEST_SCHEDULE_PAYLOAD.rows,
        ['? = Questionable', ...Array(16).fill('')],
      ],
      backgrounds: [
        ...TEST_SCHEDULE_PAYLOAD.backgrounds,
        Array(17).fill('#ffffff'),
      ],
    };
    const parsed = parseSchedulePayload(withLegend, new Date('2026-12-19T20:00:00Z'));
    expect(parsed.legend).toHaveLength(3);
    expect(parsed.legend[2]).toMatchObject({
      text: '? = Questionable',
      isYellow: false,
    });
  });

  it('parses the Balls sheet metadata, player balances, statuses, and activity log', () => {
    const parsed = parseBallsSheet(TEST_SCHEDULE_PAYLOAD.balls);
    expect(parsed.hasBallsSheet).toBe(true);
    expect(parsed.data.targetPerPlayer).toBe(2);
    expect(parsed.data.startingStock).toBe(24);
    expect(parsed.data.players).toHaveLength(11);

    // Covers all 4 statuses and skips the Total row
    expect(parsed.data.players[0]).toMatchObject({
      group: 'women',
      name: 'Maya Tanaka',
      distributed: 2,
      used: 0,
      onHand: 2,
      status: 'stocked',
      statusLabel: 'Stocked',
    });
    expect(parsed.data.players[1]).toMatchObject({
      name: 'Claire Santos',
      distributed: 2,
      used: 1,
      onHand: 1,
      status: 'low',
      statusLabel: 'Low — Refill',
    });
    expect(parsed.data.players[2]).toMatchObject({
      name: 'Hannah Park',
      distributed: 2,
      used: 2,
      onHand: 0,
      status: 'out',
      statusLabel: 'Out — Refill',
    });
    expect(parsed.data.players[3]).toMatchObject({
      name: 'Chloe Bennett',
      distributed: 0,
      used: 0,
      onHand: 0,
      status: 'not_issued',
      statusLabel: 'Not Issued',
    });
    expect(parsed.data.players[7]).toMatchObject({
      group: 'men',
      name: 'Alex Rivera',
      distributed: 4,
      used: 2,
      onHand: 2,
      status: 'stocked',
    });

    // Activity log parsed cleanly
    expect(parsed.data.log).toHaveLength(9);
    expect(parsed.data.log[0]).toMatchObject({
      date: '1/3/2027',
      playerName: 'Maya Tanaka',
      action: 'issued',
      qty: 2,
      notes: 'Season starter',
    });
    expect(parsed.data.log[8]).toMatchObject({
      date: '1/17/2027',
      playerName: 'Alex Rivera',
      action: 'refill',
      qty: 2,
      notes: 'Topped back up',
    });
  });

  it('handles pre-distribution Balls sheet (all zeros, empty log) and missing Balls sheet', () => {
    const preDist = parseBallsSheet({
      sheetName: 'Balls',
      rows: [
        ['Team — Ball Distribution', '', '', '', '', '', '', '', 'Activity Log', '', '', '', ''],
        ['Target / Player', '2', 'Starting Stock', '', '', '', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', '', '', '', '', '', ''],
        ['Group', 'Rank', 'Name', 'Distributed', 'Used', 'On Hand', 'Status', '', 'Date', 'Player', 'Action', 'Qty', 'Match / Notes'],
        ['Women', '3.0', 'Maya Tanaka', '0', '0', '0', '⚪ Not Issued', '', '', '', '', '', ''],
        ['Men', '4.0', 'Alex Rivera', '0', '0', '0', '⚪ Not Issued', '', '', '', '', '', ''],
        ['Total', '', '2 players', '0', '0', '0', '0 holding balls', '', '', '', '', '', ''],
      ],
    });
    expect(preDist.hasBallsSheet).toBe(true);
    expect(preDist.data.startingStock).toBeNull();
    expect(preDist.data.players).toHaveLength(2);
    expect(preDist.data.players.every((p) => p.status === 'not_issued')).toBe(true);
    expect(preDist.data.log).toHaveLength(0);

    const missing = parseBallsSheet(null);
    expect(missing.hasBallsSheet).toBe(false);
    expect(missing.data.players).toHaveLength(0);
    expect(missing.data.log).toHaveLength(0);
  });

  it('splits regular-season matches into 1st/2nd halves, counts player matches per half, and detects tentative lineups', () => {
    const withHalves = {
      updatedAt: '2026-12-27T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan', '10-Jan', '17-Jan', '24-Jan', '31-Jan', '7-Feb', '14-Feb', '21-Feb', '28-Feb', '21-Mar'],
        ['', '', 'Time', '9:30 AM', '12:30 PM', '8:00 AM', '9:30 AM', '', '9:30 AM', '1:30 PM', '12:30 PM', '9:30 AM', 'TBD'],
        ['', '', 'Vs Team', 'Opp 1', 'Opp 2', 'Opp 3', 'Opp 4', 'BYE', 'Opp 5', 'Opp 6', 'Opp 7', 'Opp 8', 'Playoffs - Semis'],
        ['', '', '', '', '', '', '', '', '', '', '', '', ''],
        ['Rank', 'Name', '1H / 2H (Tot)', 'Park', 'Park', 'Park', 'Park', '', 'Park', 'Park', 'Park', 'Park', 'TBD'],
        ['3.0', 'Claire Santos', '2 / 2 (4)', 'Line 1', '', 'Line 2', '', '', 'Line 1?', '', 'Line 2?', '', ''],
        ['', '', '', '', '', '', '', '', '', '', '', '', ''],
        ['4.0', 'Alex Rivera', '2 / 1 (3)', 'Line 1', 'Line 2', '', '', '', 'Line 1?', '', '', '', ''],
        ['4.0', 'Devon Brooks', '0', '', '', '', '', '', '', '', '', '', ''],
      ],
      backgrounds: Array.from({ length: 10 }, () => Array(13).fill('#ffffff')),
    };

    const parsed = parseSchedulePayload(withHalves, new Date('2026-12-27T20:00:00Z'));
    expect(parsed.matches.map((m) => m.half)).toEqual([
      'first',
      'first',
      'first',
      'first',
      'other', // BYE
      'second',
      'second',
      'second',
      'second',
      'other', // Playoffs
    ]);

    expect(parsed.matches[0].isTentativeMatch).toBe(false);
    expect(parsed.matches[5].isTentativeMatch).toBe(true); // 7-Feb has Line 1?
    expect(parsed.matches[7].isTentativeMatch).toBe(true); // 21-Feb has Line 2?
    expect(parsed.matches[6].isTentativeMatch).toBe(false); // 14-Feb empty

    const claire = parsed.players.find((p) => p.name === 'Claire Santos')!;
    expect(claire).toMatchObject({
      firstHalfMatches: 2,
      secondHalfMatches: 2,
      scheduledMatches: 4,
    });
    expect(claire.cells[3].isTentativeLineup).toBe(false);
    expect(claire.cells[8].isTentativeLineup).toBe(true);

    const alex = parsed.players.find((p) => p.name === 'Alex Rivera')!;
    expect(alex).toMatchObject({
      firstHalfMatches: 2,
      secondHalfMatches: 1,
      scheduledMatches: 3,
    });

    const devon = parsed.players.find((p) => p.name === 'Devon Brooks')!;
    expect(devon).toMatchObject({
      firstHalfMatches: 0,
      secondHalfMatches: 0,
      scheduledMatches: 0,
    });
  });

  it('splits 2027 regular-season matches at Lunar New Year (Feb 6) when 10-Jan moves to 7-Mar', () => {
    const rescheduled = {
      updatedAt: '2026-12-29T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Kilauea Heat 7.0 Mixed 18+ 2027'],
        ['Captain', 'Brian', 'Date', '3-Jan', '10-Jan', '17-Jan', '24-Jan', '31-Jan', '7-Feb', '14-Feb', '21-Feb', '28-Feb', '7-Mar'],
        ['', '', 'Time', '9:30 AM', '', '8:00 AM', '9:30 AM', '', '9:30 AM', '1:30 PM', '12:30 PM', '9:30 AM', '8:00 AM'],
        ['', '', 'Vs Team', 'Opp 1', 'BYE', 'Opp 2', 'Opp 3', 'BYE', 'Opp 4', 'Opp 5', 'Opp 6', 'Opp 7', 'Opp 8'],
        ['', '', '', '', '', '', '', '', '', '', '', '', ''],
        ['Rank', 'Name', '1H / 2H (Tot)', 'Park', 'Moved to Sun 3/7', 'Park', 'Park', '', 'Park', 'Park', 'Park', 'Park', 'Park'],
        ['3.0', 'Anthony Chow', '1 / 3 (4)', '', '', '', 'Line 3', '', 'Line 1?', '', '?', 'Line 3?', 'Line 3?'],
      ],
      backgrounds: Array.from({ length: 7 }, () => Array(13).fill('#ffffff')),
    };

    const parsed = parseSchedulePayload(rescheduled, new Date('2026-12-29T20:00:00Z'));
    expect(parsed.matches.map((m) => m.half)).toEqual([
      'first',  // 3-Jan
      'other',  // 10-Jan BYE
      'first',  // 17-Jan
      'first',  // 24-Jan
      'other',  // 31-Jan BYE
      'second', // 7-Feb
      'second', // 14-Feb
      'second', // 21-Feb
      'second', // 28-Feb
      'second', // 7-Mar
    ]);

    const anthony = parsed.players.find((p) => p.name === 'Anthony Chow')!;
    expect(anthony).toMatchObject({
      firstHalfMatches: 1,
      secondHalfMatches: 3,
      scheduledMatches: 4,
    });
  });

  it('trims trailing unassigned BYE/Make-up/Playoff columns while keeping mid-season BYEs and assigned playoffs', () => {
    const withPostSeason = {
      updatedAt: '2026-12-27T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan', '31-Jan', '28-Feb', '7-Mar', '14-Mar', '21-Mar', '28-Mar'],
        ['', '', 'Time', '9:30 AM', '', '9:30 AM', '', '', 'TBD', 'TBD'],
        ['', '', 'Vs Team', 'Opp 1', 'BYE', 'Opp 8', 'BYE', 'BYE', 'Playoffs - Semis', 'Playoffs - Finals'],
        ['', '', '', '', '', '', '', '', '', ''],
        ['Rank', 'Name', '1H / 2H (Tot)', 'Park', '', 'Park', 'Make-up Deadline', '', 'TBD', 'TBD'],
        ['3.0', 'Claire Santos', '1 / 1 (2)', 'Line 1', '', 'Line 1?', '', '', '', ''],
      ],
      backgrounds: Array.from({ length: 7 }, () => Array(10).fill('#ffffff')),
    };

    const parsed = parseSchedulePayload(withPostSeason, new Date('2026-12-27T20:00:00Z'));
    expect(getVisibleScheduleMatches(parsed.matches, parsed.players).map((m) => m.dateLabel)).toEqual([
      '3-Jan',
      '31-Jan',
      '28-Feb',
    ]);

    const withAssignedPlayoff = {
      ...withPostSeason,
      rows: withPostSeason.rows.map((row, idx) =>
        idx === 6 ? [...row.slice(0, 8), 'Line 1', ''] : row
      ),
    };
    const parsedAssigned = parseSchedulePayload(withAssignedPlayoff, new Date('2026-12-27T20:00:00Z'));
    expect(
      getVisibleScheduleMatches(parsedAssigned.matches, parsedAssigned.players).map((m) => m.dateLabel)
    ).toEqual(['3-Jan', '31-Jan', '28-Feb', '7-Mar', '14-Mar', '21-Mar']);
  });

  it('classifies Home, Away, and unknown match venues via parseMatchVenueType', () => {
    expect(parseMatchVenueType('CORP (Home)')).toBe('home');
    expect(parseMatchVenueType('Park A (H)')).toBe('home');
    expect(parseMatchVenueType('CORP (Away)')).toBe('away');
    expect(parseMatchVenueType('Park B (A)')).toBe('away');
    expect(parseMatchVenueType('@ Rival Club')).toBe('away');
    expect(parseMatchVenueType('Park A')).toBe('unknown');
    expect(parseMatchVenueType('CORP (Home)', true)).toBe('unknown');
  });

  it('formats court labels cleanly via formatCourtsLabel', () => {
    expect(formatCourtsLabel('8, 9, 10')).toBe('Cts 8, 9, 10');
    expect(formatCourtsLabel('6, 7 and 8')).toBe('Cts 6, 7 and 8');
    expect(formatCourtsLabel('4')).toBe('Ct 4');
    expect(formatCourtsLabel('Cts 2, 3, 4')).toBe('Cts 2, 3, 4');
    expect(formatCourtsLabel('Court 1')).toBe('Court 1');
    expect(formatCourtsLabel('Private Facility')).toBe('Private Facility');
    expect(formatCourtsLabel('TBD')).toBe('TBD');
    expect(formatCourtsLabel('')).toBe('');
    expect(formatCourtsLabel('   ')).toBe('');
  });

  it('parses optional Courts row, flags yellow Courts changes, keeps roster intact, and defaults to empty when absent', () => {
    const withoutCourts = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-19T20:00:00Z')
    );
    expect(withoutCourts.matches[0].courts).toBe('');
    expect(withoutCourts.matches[0].cellBackgrounds.courts).toBe('#ffffff');

    const withCourts = {
      updatedAt: '2026-12-29T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan', '10-Jan', '17-Jan'],
        ['', '', 'Time', '9:30 AM', '', '8:00 AM'],
        ['', '', 'Vs Team', 'Opp 1', 'BYE', 'Opp 2'],
        ['', '', '', '', '', ''],
        ['', '', 'Location', 'CORP (Home)', 'Moved to Sun 1/17', 'CORP (Away)'],
        ['Rank', 'Name', '1H / 2H (Tot)\nCourts', '8, 9, 10', '', '2, 3, 4'],
        ['3.0', 'Claire Santos', '1 / 0 (1)', 'Line 1', '', ''],
        ['', '', '', '', '', ''],
        ['4.0', 'Alex Rivera', '1 / 0 (1)', 'Line 1', '', ''],
      ],
      backgrounds: [
        Array(6).fill('#ffffff'),
        Array(6).fill('#ffffff'),
        Array(6).fill('#ffffff'),
        Array(6).fill('#ffffff'),
        Array(6).fill('#ffffff'),
        ['#ffffff', '#ffffff', '#ffffff', '#e6f3f8', '#fff2cc', '#fff2cc'],
        ['#b6dde8', '#b6dde8', '#b6dde8', '#b6dde8', '#b6dde8', '#fff2cc'],
        Array(6).fill('#ffffff'),
        Array(6).fill('#f2dbdb'),
        Array(6).fill('#ffffff'),
      ],
    };

    const parsed = parseSchedulePayload(withCourts, new Date('2026-12-19T20:00:00Z'));
    expect(parsed.matches[0]).toMatchObject({
      location: 'CORP (Home)',
      courts: '8, 9, 10',
      hasScheduleChange: false,
    });
    expect(parsed.matches[1]).toMatchObject({
      isBye: true,
      courts: '',
    });
    expect(parsed.matches[2]).toMatchObject({
      location: 'CORP (Away)',
      courts: '2, 3, 4',
      hasScheduleChange: true,
    });
    expect(parsed.matches[2].changedFields).toContain('Courts');
    expect(parsed.players.map((p) => p.name)).toEqual(['Claire Santos', 'Alex Rivera']);
    expect(parsed.players.map((p) => p.group)).toEqual(['women', 'men']);
  });
});
