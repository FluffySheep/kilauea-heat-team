import type { RawSheetPayload } from '../types/schedule';

/**
 * 100% synthetic sample schedule matching the exact 21x17 structure of the
 * Google Sheet Schedule tab. Contains ZERO real player names or phone numbers.
 * Used for unit tests and ?demo=1 preview mode.
 */
const W = '#ffffff';
const Y = '#ffff00';
const B = '#b6dde8';
const R = '#f2dbdb';

export const DEMO_SCHEDULE_PAYLOAD: RawSheetPayload = {
  updatedAt: '2026-12-19T18:00:00.000Z',
  timeZone: 'Pacific/Honolulu',
  sheetName: 'Schedule',
  rows: [
    ['Kilauea Heat 7.0 Mixed 18+ 2027 (Sample Demo)', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    ['Captain', 'Alex Rivera', 'Date', '3-Jan', '10-Jan', '17-Jan', '24-Jan', '31-Jan', '7-Feb', '14-Feb', '21-Feb', '28-Feb', '7-Mar', '14-Mar', '21-Mar', '28-Mar', '4-Apr'],
    ['Cell #', '808-555-0100', 'Time', '9:00 AM', '11:30 AM', '9:00 AM', '', '1:00 PM', '9:00 AM', '10:30 AM', '9:00 AM', '1:00 PM', '9:00 AM', '10:30 AM', '9:00 AM', '11:00 AM', '9:00 AM'],
    ['', '', 'Vs Team', 'Diamond Head Aces', 'Manoa Smashers', 'Ala Moana Lobbers', 'BYE', 'Kahala Volley', 'Kailua Breeze', 'Waikiki Breakers', 'Diamond Head Aces', 'Manoa Smashers', 'Ala Moana Lobbers', 'Kahala Volley', 'Kailua Breeze', 'Waikiki Breakers', 'Playoff Semis'],
    ['', 'Opp. Cpt Phone #', '', '808-555-0141', '808-555-0142', '808-555-0143', '', '808-555-0145', '808-555-0146', '808-555-0147', '808-555-0141', '808-555-0142', '808-555-0143', '808-555-0145', '808-555-0146', '808-555-0147', ''],
    ['Rank', 'Waiver / Name', 'Location', 'Kilauea District Park', 'Manoa Valley Courts', 'Ala Moana Tennis', '', 'Kilauea District Park', 'Kailua District Park', 'Diamond Head TC', 'Diamond Head TC', 'Kilauea District Park', 'Kilauea District Park', 'Kahala Community', 'Kilauea District Park', 'Kilauea District Park', 'TBD'],
    ['3.5', '❌Maya Tanaka', '', 'Line 1', 'X', '', '', 'Line 2', '', 'X', '', '', '', '', '', '', ''],
    ['3.0', '✅ Claire Santos', '', 'Line 2', '', 'X', '', '', 'Line 1', '', '', 'X', '', '', '', '', ''],
    ['3.0', '❌Hannah Park', '', 'X', 'Line 3', '', '', 'X', '', '', '?', '', '', '', '', '', ''],
    ['3.5', '✅ Chloe Bennett', '', 'Line 3', 'Line 1', '', '', 'Line 1', 'X', '', '', '', '', 'X', '', '', ''],
    ['3.5', '❌Nadia Okafor', '', '', 'Line 2', 'Line 1', '', '', '', 'Line 1', '', '', 'X', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    ['3.5', '❌ Daniel Cho', '', 'Line 1', 'Line 2', '', '', 'X', '', '', '', '', '', '', '', '', ''],
    ['3.0', '❌Marcus Lee', '', 'X', '', 'Line 2', '', '', 'Line 2', 'X', '', '', '', '', '', '', ''],
    ['4.0', '✅ Alex Rivera', '', 'Line 2', 'Line 1', 'Line 1', '', 'Line 1', 'Line 1', '', '', '', '', '', '', '', ''],
    ['4.0', '✅ Devon Brooks ', '', 'Line 3', 'X', '', '', 'Line 2', '', 'Line 1', '', 'X', '', '', '', '', ''],
    ['4.0', '❌Samir Patel', '', '', 'Line 3', 'X', '', '', 'X', '', '?', '', '', '', '', '', ''],
    ['3.5', '✅ Kai Nakamura', '', '', '', 'Line 3', '', 'Line 3', '', '', '', '', 'X', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    ['X = Not available', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    ['Yellow = Schedule change', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
  ],
  backgrounds: [
    Array(17).fill(W),
    Array(17).fill(W),
    // Week 2 (col 4 = 10-Jan) Time is highlighted yellow for schedule change!
    [W, Y, W, W, Y, W, W, W, W, W, W, W, W, W, W, W, W],
    Array(17).fill(W),
    Array(17).fill(W),
    // Row 6 header bar is light blue, except col 4 (10-Jan) Location highlighted yellow!
    [B, B, B, B, Y, B, B, B, B, B, B, B, B, B, B, B, B],
    // Women rows (col C rose)
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    // Rose divider row
    Array(17).fill(R),
    // Men rows (col C rose)
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    [W, W, R, W, W, W, W, W, W, W, W, W, W, W, W, W, W],
    // Bottom light-blue divider row
    Array(17).fill(B),
    // Legend rows
    Array(17).fill(W),
    [Y, ...Array(16).fill(W)],
  ],
};
