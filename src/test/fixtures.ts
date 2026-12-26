import type { RawSheetPayload } from '../types/schedule';

/**
 * Test-only synthetic schedule & waivers fixture (never imported by application UI).
 * Contains zero real personal info or phone numbers.
 */
const W = '#ffffff';
const Y = '#ffff00';
const B = '#b6dde8';
const R = '#f2dbdb';

export const TEST_SCHEDULE_PAYLOAD: RawSheetPayload = {
  updatedAt: '2026-12-19T18:00:00.000Z',
  timeZone: 'Pacific/Honolulu',
  sheetName: 'Schedule',
  rows: [
    ['Sample 7.0 Mixed 18+ 2027', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    ['Captain', 'Alex Rivera', 'Date', '3-Jan', '10-Jan', '17-Jan', '24-Jan', '31-Jan', '7-Feb', '14-Feb', '21-Feb', '28-Feb', '7-Mar', '14-Mar', '21-Mar', '28-Mar', '4-Apr'],
    ['', '', 'Time', '9:00 AM', '11:30 AM', '9:00 AM', '', '1:00 PM', '9:00 AM', '10:30 AM', '9:00 AM', '1:00 PM', '9:00 AM', '10:30 AM', '9:00 AM', '11:00 AM', '9:00 AM'],
    ['', '', 'Vs Team', 'Team Alpha', 'Team Beta', 'Team Gamma', 'BYE', 'Team Delta', 'Team Echo', 'Team Foxtrot', 'Team Alpha', 'Team Beta', 'Team Gamma', 'Team Delta', 'Team Echo', 'Team Foxtrot', 'Playoffs'],
    ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    ['Rank', 'Name', 'Location', 'Park A', 'Manoa Valley Courts', 'Park C', '', 'Park A', 'Park D', 'Park E', 'Park E', 'Park A', 'Park A', 'Park F', 'Park A', 'Park A', 'TBD'],
    // Women (3.5, 3.0, 3.0, 3.5, 3.5)
    ['3.5', 'Maya Tanaka', '', 'Line 1', 'X', '', '', '', '', 'X', '', '', '', '', '', '', ''],
    ['3.0', 'Claire Santos', '', 'Line 2', 'Line 1', 'X', '', 'X', '', '', '', 'X', '', '', '', '', ''],
    ['3.0', 'Hannah Park', '', 'X', 'Line 2', 'Line 1', '', 'X', '', '', '?', '', '', '', '', '', ''],
    ['3.5', 'Chloe Bennett', '', 'Line 3', '', 'Line 3', '', '', 'X', '', '', '', '', 'X', '', '', ''],
    ['3.5', 'Nadia Okafor', '', '', 'Line 3', 'Line 2', '', '', '', '', '', '', 'X', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    // Men (3.5, 3.0, 4.0, 4.0, 4.0, 3.5)
    ['3.5', 'Daniel Cho', '', 'Line 1', 'Line 3', '', '', 'X', '', '', '', '', '', '', '', '', ''],
    ['3.0', 'Marcus Lee', '', 'X', '', 'Line 2', '', 'X', '', 'X', '', '', '', '', '', '', ''],
    ['4.0', 'Alex Rivera', '', 'Line 2', 'Line 1', 'Line 1', '', '', '', '', '', '', '', '', '', '', ''],
    ['4.0', 'Devon Brooks ', '', '', 'X', '', '', '', '', '', '', 'X', '', '', '', '', ''],
    ['4.0', 'Samir Patel', '', '', 'Line 2', 'X', '', '', 'X', '', '?', '', '', '', '', '', ''],
    ['3.5', 'Kai Nakamura', '', 'Line 3', '', 'Line 3', '', '', '', '', '', '', 'X', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    ['X = Not available', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    ['Yellow = Schedule change', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
  ],
  backgrounds: [
    Array(17).fill(W),
    Array(17).fill(W),
    [W, W, W, W, Y, W, W, W, W, W, W, W, W, W, W, W, W],
    Array(17).fill(W),
    Array(17).fill(W),
    [B, B, B, B, Y, B, B, B, B, B, B, B, B, B, B, B, B],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    Array(17).fill(R),
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    Array(17).fill(B),
    Array(17).fill(W),
    [Y, ...Array(16).fill(W)],
  ],
  waivers: {
    sheetName: 'Waivers',
    rows: [
      ['Sample 7.0 Mixed 18+ 2027 — Waivers', '', '', ''],
      ['Group', 'Rank', 'Name', 'Waiver'],
      ['Women', '3.5', 'Maya Tanaka', '❌ Pending'],
      ['Women', '3.0', 'Claire Santos', '✅ Signed'],
      ['Women', '3.0', 'Hannah Park', '❌ Pending'],
      ['Women', '3.5', 'Chloe Bennett', '✅ Signed'],
      ['Women', '3.5', 'Nadia Okafor', '❌ Pending'],
      ['Men', '3.5', 'Daniel Cho', '❌ Pending'],
      ['Men', '3.0', 'Marcus Lee', '❌ Pending'],
      ['Men', '4.0', 'Alex Rivera', '✅ Signed'],
      ['Men', '4.0', 'Devon Brooks', '✅ Signed'],
      ['Men', '4.0', 'Samir Patel', '❌ Pending'],
      ['Men', '3.5', 'Kai Nakamura', '✅ Signed'],
    ],
  },
  balls: {
    sheetName: 'Balls',
    rows: [
      ['Sample 7.0 Mixed 18+ 2027 — Ball Distribution', '', '', '', '', '', '', '', 'Ball Activity Log', '', '', '', ''],
      ['Target / Player', '2', 'Starting Stock', '24', 'Reserve Left', '12', '2 need refill', '', 'Record each handout, match use, or refill below.', '', '', '', ''],
      ['', '', '', '', '', '', '', '', '', '', '', '', ''],
      ['Group', 'Rank', 'Name', 'Distributed', 'Used', 'On Hand', 'Status', '', 'Date', 'Player', 'Action', 'Qty', 'Match / Notes'],
      ['Women', '3.5', 'Maya Tanaka', '2', '0', '2', '✅ Stocked', '', '1/3/2027', 'Maya Tanaka', 'Issued', '2', 'Season starter'],
      ['Women', '3.0', 'Claire Santos', '2', '1', '1', '🟡 Low — Refill', '', '1/3/2027', 'Claire Santos', 'Issued', '2', 'Season starter'],
      ['Women', '3.0', 'Hannah Park', '2', '2', '0', '🔴 Out — Refill', '', '1/3/2027', 'Hannah Park', 'Issued', '2', 'Season starter'],
      ['Women', '3.5', 'Chloe Bennett', '0', '0', '0', '⚪ Not Issued', '', '1/10/2027', 'Claire Santos', 'Used', '1', 'vs Team Beta Line 1'],
      ['Women', '3.5', 'Nadia Okafor', '0', '0', '0', '⚪ Not Issued', '', '1/10/2027', 'Hannah Park', 'Used', '2', 'vs Team Beta Line 2'],
      ['Men', '3.5', 'Daniel Cho', '2', '0', '2', '✅ Stocked', '', '1/3/2027', 'Daniel Cho', 'Issued', '2', 'Season starter'],
      ['Men', '3.0', 'Marcus Lee', '0', '0', '0', '⚪ Not Issued', '', '1/10/2027', 'Alex Rivera', 'Issued', '2', 'Season starter'],
      ['Men', '4.0', 'Alex Rivera', '4', '2', '2', '✅ Stocked', '', '1/10/2027', 'Alex Rivera', 'Used', '2', 'vs Team Beta'],
      ['Men', '4.0', 'Devon Brooks', '0', '0', '0', '⚪ Not Issued', '', '1/17/2027', 'Alex Rivera', 'Refill', '2', 'Topped back up'],
      ['Men', '4.0', 'Samir Patel', '0', '0', '0', '⚪ Not Issued', '', '', '', '', '', ''],
      ['Men', '3.5', 'Kai Nakamura', '0', '0', '0', '⚪ Not Issued', '', '', '', '', '', ''],
      ['Total', '', '11 players', '12', '5', '7', '4 holding balls', '', '', '', '', '', ''],
    ],
  },
};
