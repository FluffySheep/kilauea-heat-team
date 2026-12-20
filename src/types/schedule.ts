export interface RawWaiversData {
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
}

export interface RawSheetPayload {
  updatedAt: string;
  timeZone: string;
  sheetName: string;
  rows: string[][];
  backgrounds: string[][];
  waivers?: RawWaiversData | null;
}

export type PlayerGroup = 'women' | 'men' | 'other';
export type WaiverStatus = 'signed' | 'missing' | 'unknown';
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
  notes: string;
}

export interface MatchColumn {
  colIndex: number;
  dateLabel: string;
  isoDate: string | null;
  weekdayLabel: string;
  time: string;
  vsTeam: string;
  oppCaptainPhone: string;
  location: string;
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

export interface ParsedSchedule {
  title: string;
  seasonYear: number;
  captainName: string;
  captainPhone: string;
  matches: MatchColumn[];
  players: PlayerRow[];
  waivers: WaiverEntry[];
  hasWaiversSheet: boolean;
  legend: LegendItem[];
  updatedAt: string;
  timeZone: string;
  sheetName: string;
}
