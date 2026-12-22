export interface RawWaiversData {
  sheetName: string;
  rows: string[][];
  backgrounds?: string[][];
}

export interface RawMatchupsData {
  sheetName: string;
  rows: string[][];
  backgrounds?: string[][];
}

export interface RawSheetResponse {
  ok: boolean;
  error?: string;
  message?: string;
  updatedAt?: string;
  timeZone?: string;
  sheetName?: string;
  rows?: string[][];
  backgrounds?: string[][];
  waivers?: RawWaiversData | null;
  matchups?: RawMatchupsData | null;
}

export interface RawSheetPayload {
  updatedAt: string;
  timeZone: string;
  sheetName: string;
  rows: string[][];
  backgrounds: string[][];
  waivers?: RawWaiversData | null;
  matchups?: RawMatchupsData | null;
}

export type PlayerGroup = 'women' | 'men' | 'other';
export type WaiverStatus = 'signed' | 'missing' | 'unknown';
export type AvailabilitySubmissionStatus = 'sent' | 'partial' | 'pending' | 'unknown';
export type AvailabilityStatus = 'available' | 'unavailable' | 'tentative' | 'assigned';

export interface AvailabilityCell {
  rawValue: string;
  status: AvailabilityStatus;
  label: string;
  bgHex: string;
  isScheduleChange: boolean;
  isLineupHighlight: boolean;
}

export interface PlayerRow {
  id: string;
  rowIndex: number;
  group: PlayerGroup;
  rank: string;
  name: string;
  rawName: string;
  waiverStatus: WaiverStatus;
  cells: Record<number, AvailabilityCell>;
}

export interface WaiverEntry {
  id: string;
  group: PlayerGroup;
  rank: string;
  name: string;
  status: WaiverStatus;
  statusLabel: string;
  availabilityStatus: AvailabilitySubmissionStatus;
  availabilityLabel: string;
  notes: string;
}

export interface LineWinPct {
  lineNumber: 1 | 2 | 3;
  label: string;
  winPct: number | null;
  tier: MatchupTier | null;
}

export interface MatchColumn {
  colIndex: number;
  dateLabel: string;
  isoDate: string | null;
  weekdayLabel: string;
  time: string;
  vsTeam: string;
  oppCaptainName: string;
  oppCaptainPhone: string;
  location: string;
  seedWinLabel: string;
  powerRankLabel: string;
  winPct: number | null;
  winPctLabel: string;
  matchupTier: MatchupTier | null;
  lineWinPcts: LineWinPct[];
  hasScheduleChange: boolean;
  changedFields: string[];
  cellBackgrounds: {
    date: string;
    time: string;
    vsTeam: string;
    oppCaptainPhone: string;
    location: string;
  };
  isPast: boolean;
  isToday: boolean;
  isNext: boolean;
  isBye: boolean;
}

export interface LegendItem {
  text: string;
  bgHex: string;
  isYellow: boolean;
}

export type MatchupTier = 'strong-favorite' | 'favorite' | 'toss-up' | 'underdog' | 'other';

export interface SuggestedLineupCourt {
  court: string;
  pair: string;
}

export interface SuggestedLineup {
  raw: string;
  courts: SuggestedLineupCourt[];
  winPctLabel: string;
}

export interface TeamMatchupEntry {
  id: string;
  powerRank: number | null;
  powerRankLabel: string;
  opponent: string;
  outlook: string;
  tier: MatchupTier;
  winPct: number | null;
  winPctLabel: string;
  expCourtsLabel: string;
  oppStyle: string;
  keyPairs: string[];
  aTeamLineup: SuggestedLineup;
  rotationLineup: SuggestedLineup;
  gamePlan: string;
  isTwoLineAlert: boolean;
}

export interface ParsedMatchups {
  title: string;
  summary: string;
  entries: TeamMatchupEntry[];
}

export interface ParsedSchedule {
  title: string;
  seasonYear: number;
  captainName: string;
  captainPhone: string;
  matches: MatchColumn[];
  players: PlayerRow[];
  waivers: WaiverEntry[];
  hasWaiversSheet: boolean;
  matchups: ParsedMatchups | null;
  hasMatchupsSheet: boolean;
  legend: LegendItem[];
  updatedAt: string;
  timeZone: string;
  sheetName: string;
}
