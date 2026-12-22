import { describe, expect, it } from 'vitest';
import {
  classifyAvailabilityCell,
  getMatchAvailabilitySummary,
  isGreenHighlight,
  isYellowHighlight,
  parseLineWinPcts,
  parseMatchupsSheet,
  parseOppCaptainCell,
  parseSchedulePayload,
  parseSuggestedLineup,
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
});

describe('parseOppCaptainCell', () => {
  it('splits opposing captain name and phone across formats', () => {
    expect(parseOppCaptainCell('Avery L Grant\n808-555-0141')).toEqual({
      name: 'Avery L Grant',
      phone: '808-555-0141',
    });
    expect(parseOppCaptainCell('Avery L Grant · 808-555-0141')).toEqual({
      name: 'Avery L Grant',
      phone: '808-555-0141',
    });
    expect(parseOppCaptainCell('808-555-0141')).toEqual({
      name: '',
      phone: '808-555-0141',
    });
    expect(parseOppCaptainCell('Avery L Grant')).toEqual({
      name: 'Avery L Grant',
      phone: '',
    });
    expect(parseOppCaptainCell('')).toEqual({
      name: '',
      phone: '',
    });
  });
});

describe('parseLineWinPcts', () => {
  it('parses per-line win % strings across newlines and handles empty inputs', () => {
    expect(parseLineWinPcts('L1: 55%\nL2: 45%\nL3: 90%*')).toEqual([
      { lineNumber: 1, label: '55%', winPct: 55, tier: 'favorite' },
      { lineNumber: 2, label: '45%', winPct: 45, tier: 'toss-up' },
      { lineNumber: 3, label: '90%*', winPct: 90, tier: 'strong-favorite' },
    ]);
    expect(parseLineWinPcts('')).toEqual([]);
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
    expect(parsed.captainPhone).toBe('808-555-0100');
    expect(parsed.matches).toHaveLength(14);

    // First week is Jan 3, 2027 (Sunday) and flagged as next match in Dec 2026
    expect(parsed.matches[0]).toMatchObject({
      dateLabel: '3-Jan',
      isoDate: '2027-01-03',
      weekdayLabel: 'Sun',
      oppCaptainName: 'Avery Grant',
      oppCaptainPhone: '808-555-0141',
      powerRankLabel: '#1',
      winPct: 42,
      winPctLabel: '42%',
      matchupTier: 'underdog',
      lineWinPcts: [
        { lineNumber: 1, label: '55%', winPct: 55, tier: 'favorite' },
        { lineNumber: 2, label: '45%', winPct: 45, tier: 'toss-up' },
        { lineNumber: 3, label: '54%', winPct: 54, tier: 'favorite' },
      ],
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
      winPct: null,
      winPctLabel: '',
      lineWinPcts: [],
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

  it('handles sparse/empty season template (before times/opponents are entered) and extra playoff columns', () => {
    const sparse = {
      updatedAt: '2026-12-19T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Team Test 2027'],
        ['Captain', 'Pat', 'Date', '3-Jan', '10-Jan', '11-Apr'],
        ['Cell #', '808-555-0199', 'Time'],
        ['', '', 'Vs Team'],
        ['', 'Opp. Cpt Phone #'],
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
        ['#ffffff', '#ffff00'],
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
    expect(parsed.hasMatchupsSheet).toBe(false);
    expect(parsed.matchups).toBeNull();
  });

  it('parses Team Matchups tab including court pairings, tiers, and rotation win%', () => {
    const lineup = parseSuggestedLineup('#1D: Alex/Claire | #2D: Daniel/Maya | #3D: Devon/Hannah (62%)');
    expect(lineup.winPctLabel).toBe('62%');
    expect(lineup.courts).toEqual([
      { court: '#1D', pair: 'Alex/Claire' },
      { court: '#2D', pair: 'Daniel/Maya' },
      { court: '#3D', pair: 'Devon/Hannah' },
    ]);

    const { matchups, hasMatchupsSheet } = parseMatchupsSheet(TEST_SCHEDULE_PAYLOAD.matchups);
    expect(hasMatchupsSheet).toBe(true);
    expect(matchups?.entries).toHaveLength(4);
    expect(matchups?.entries[0]).toMatchObject({
      opponent: 'Team Delta',
      powerRank: 7,
      tier: 'strong-favorite',
      winPct: 81,
      isTwoLineAlert: true,
    });
    expect(matchups?.entries[0].rotationLineup.winPctLabel).toBe('66%');
    expect(matchups?.entries[1].keyPairs).toHaveLength(2);
    expect(matchups?.entries[2].tier).toBe('toss-up');
    expect(matchups?.entries[3].tier).toBe('underdog');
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
});
