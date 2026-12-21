import type { RawSheetPayload } from '../types/schedule';

/**
 * Test-only synthetic schedule & waivers fixture (never imported by application UI).
 * Contains zero real personal info.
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
    ['Sample 7.0 Mixed 18+ 2027', '', 'Line Win%', 'L1: 55%\nL2: 45%\nL3: 54%', 'L1: 36%\nL2: 17%\nL3: 32%', 'L1: 49%\nL2: 46%\nL3: 90%*', '', 'L1: 53%\nL2: 42%\nL3: 55%', 'L1: 21%\nL2: 51%\nL3: 50%', 'L1: 56%\nL2: 55%\nL3: 54%', '', '', '', '', '', '', ''],
    ['Captain', 'Alex Rivera', 'Date', '3-Jan', '10-Jan', '17-Jan', '24-Jan', '31-Jan', '7-Feb', '14-Feb', '21-Feb', '28-Feb', '7-Mar', '14-Mar', '21-Mar', '28-Mar', '4-Apr'],
    ['Cell #', '808-555-0100', 'Time', '9:00 AM', '11:30 AM', '9:00 AM', '', '1:00 PM', '9:00 AM', '10:30 AM', '9:00 AM', '1:00 PM', '9:00 AM', '10:30 AM', '9:00 AM', '11:00 AM', '9:00 AM'],
    ['', '', 'Vs Team', 'Team Alpha', 'Team Beta', 'Team Gamma', 'BYE', 'Team Delta', 'Team Echo', 'Team Foxtrot', 'Team Alpha', 'Team Beta', 'Team Gamma', 'Team Delta', 'Team Echo', 'Team Foxtrot', 'Playoffs'],
    ['', 'Opp. Captain', '', 'Avery Grant\n808-555-0141', 'Chris Bell\n808-555-0142', 'Casey Lin\n808-555-0143', '', 'Jordan Ellis\n808-555-0145', 'Morgan Hayes\n808-555-0146', 'Pat Kim\n808-555-0147', 'Avery Grant\n808-555-0141', 'Chris Bell\n808-555-0142', 'Casey Lin\n808-555-0143', 'Jordan Ellis\n808-555-0145', 'Morgan Hayes\n808-555-0146', 'Pat Kim\n808-555-0147', ''],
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
    [W, Y, W, W, Y, W, W, W, W, W, W, W, W, W, W, W, W],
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
  matchups: {
    sheetName: 'Team Matchups',
    rows: [
      ['Sample 7.0 Mixed 18+ 2027 — Team Matchups & Suggested Lineups', '', '', '', '', '', '', '', '', ''],
      ['Power Rank #3 of 7 · Avg Team Win% 60% (Best Lineup) · 2 Favorable · 1 Toss-Up · 1 Underdog', '', '', '', '', '', '', '', '', ''],
      ['Power Rank', 'Opponent', 'Outlook', 'Win %', 'Exp Courts', 'Opp Style', 'Key Pair(s) to Watch', 'Suggested A-Team (#1D / #2D / #3D)', 'Rotation Option (#1D / #2D / #3D)', 'Team Game Plan'],
      ['#7 (2L*)', 'Team Delta', 'Strong Favorite', '81%', '2.1 / 3', 'Scrambles (2 Lines*)', 'Jordan Ellis / Morgan Hayes (3.5+3.5, 5-1)', '#1D: Alex/Claire | #2D: Daniel/Maya | #3D: Devon/Hannah', '#1D: Samir/Hannah | #2D: Kai/Chloe | #3D: Marcus/Nadia (66%)', 'Only 2 legal lines currently on roster — great week to rotate the squad.'],
      ['#5', 'Team Beta', 'Favorite', '64%', '1.8 / 3', 'Plays In Order', 'Chris Bell / Jamie Reed (4.0+3.0, often #1D); Pat Kim / Taylor Ross (3.5+3.5)', '#1D: Daniel/Maya | #2D: Alex/Claire | #3D: Devon/Hannah', '#1D: Alex/Claire | #2D: Samir/Hannah | #3D: Kai/Chloe (57%)', 'Predictable in-order lineup — load #2D & #3D for a clean win.'],
      ['#2', 'Team Gamma', '50/50 Toss-Up', '49%', '1.5 / 3', 'Reverse-Stacker', 'Casey Lin / Riley Park (4.0+3.0, often #3D)', '#1D: Devon/Hannah | #2D: Daniel/Maya | #3D: Alex/Claire', '#1D: Samir/Hannah | #2D: Daniel/Maya | #3D: Alex/Claire (48%)', 'Known reverse-stacker — stay strong on #2D & #3D.'],
      ['#1', 'Team Alpha', 'Underdog', '42%', '1.3 / 3', 'Scrambles Order', 'Avery Grant / Quinn Cho (3.5+3.5, 7-0)', '#1D: Devon/Hannah | #2D: Alex/Claire | #3D: Daniel/Maya', '#1D: Samir/Hannah | #2D: Alex/Claire | #3D: Daniel/Chloe (39%)', 'League #1 favorite — bring full A-team and play loose.'],
    ],
  },
};
