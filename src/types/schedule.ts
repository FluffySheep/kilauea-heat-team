export interface RawWaiversData {
  sheetName: string;
  rows: string[][];
  backgrounds?: string[][];
}

export interface RawBallsData {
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
  balls?: RawBallsData | null;
}

export interface RawSheetPayload {
  updatedAt: string;
  timeZone: string;
  sheetName: string;
  rows: string[][];
  backgrounds: string[][];
  waivers?: RawWaiversData | null;
  balls?: RawBallsData | null;
}

export type SeasonHalf = 'first' | 'second' | 'other';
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
  isTentativeLineup: boolean;
  isConfirmed: boolean;
  hasWarning: boolean;
}

export interface MatchConfirmationSummary {
  confirmed: PlayerRow[];
  pending: PlayerRow[];
  totalAssigned: number;
  confirmedCount: number;
  pendingCount: number;
  allConfirmed: boolean;
}

export interface PlayerRow {
  id: string;
  rowIndex: number;
  group: PlayerGroup;
  rank: string;
  name: string;
  rawName: string;
  waiverStatus: WaiverStatus;
  firstHalfMatches: number;
  secondHalfMatches: number;
  scheduledMatches: number;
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

export type MatchVenueType = 'home' | 'away' | 'unknown';

export interface MatchColumn {
  colIndex: number;
  dateLabel: string;
  isoDate: string | null;
  weekdayLabel: string;
  time: string;
  vsTeam: string;
  location: string;
  courts: string;
  venueType: MatchVenueType;
  hasScheduleChange: boolean;
  changedFields: string[];
  cellBackgrounds: {
    date: string;
    time: string;
    vsTeam: string;
    location: string;
    courts: string;
  };
  isPast: boolean;
  isToday: boolean;
  isNext: boolean;
  isBye: boolean;
  half: SeasonHalf;
  isTentativeMatch: boolean;
}

export interface LegendItem {
  text: string;
  bgHex: string;
  isYellow: boolean;
}

export type BallStockStatus = 'not_issued' | 'out' | 'low' | 'stocked';
export type BallActionType = 'issued' | 'refill' | 'used' | 'returned' | 'other';

export interface PlayerBallBalance {
  id: string;
  group: PlayerGroup;
  rank: string;
  name: string;
  distributed: number;
  used: number;
  onHand: number;
  status: BallStockStatus;
  statusLabel: string;
}

export interface BallLogEntry {
  id: string;
  date: string;
  playerName: string;
  action: BallActionType;
  actionLabel: string;
  qty: number;
  notes: string;
}

export interface BallsTrackerData {
  targetPerPlayer: number;
  startingStock: number | null;
  players: PlayerBallBalance[];
  log: BallLogEntry[];
}

export interface ParsedSchedule {
  title: string;
  seasonYear: number;
  captainName: string;
  matches: MatchColumn[];
  players: PlayerRow[];
  waivers: WaiverEntry[];
  hasWaiversSheet: boolean;
  balls: BallsTrackerData;
  hasBallsSheet: boolean;
  legend: LegendItem[];
  updatedAt: string;
  timeZone: string;
  sheetName: string;
}
