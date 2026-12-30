import type {
  AvailabilityCell,
  AvailabilityStatus,
  AvailabilitySubmissionStatus,
  BallActionType,
  BallLogEntry,
  BallsTrackerData,
  BallStockStatus,
  LegendItem,
  MatchColumn,
  MatchConfirmationSummary,
  MatchVenueType,
  ParsedSchedule,
  PlayerBallBalance,
  PlayerGroup,
  PlayerRow,
  RawBallsData,
  RawSheetPayload,
  RawWaiversData,
  SeasonHalf,
  WaiverEntry,
  WaiverStatus,
} from '../types/schedule';

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function parseHexToRgb(hex: string): [number, number, number] | null {
  if (!hex) return null;
  const cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  return null;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) return [0, 0, l];

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  if (max === rn) {
    h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  } else if (max === gn) {
    h = ((bn - rn) / d + 2) * 60;
  } else {
    h = ((rn - gn) / d + 4) * 60;
  }
  return [h, s, l];
}

/**
 * Detects Google Sheets yellow highlight swatches (#ffff00, #fff2cc, #ffe599, #ffd966, etc.)
 * while rejecting white, gray, light-blue (#b6dde8), and rose (#f2dbdb) structural fills.
 */
export function isYellowHighlight(hex: string | undefined): boolean {
  if (!hex) return false;
  const rgb = parseHexToRgb(hex);
  if (!rgb) return false;
  const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  return h >= 38 && h <= 72 && s >= 0.35 && l >= 0.42 && l <= 0.94;
}

/**
 * Detects green highlight swatches if the captain highlights selected lineup cells in green.
 */
export function isGreenHighlight(hex: string | undefined): boolean {
  if (!hex) return false;
  const rgb = parseHexToRgb(hex);
  if (!rgb) return false;
  const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  return h >= 85 && h <= 160 && s >= 0.2 && l >= 0.35 && l <= 0.93;
}

/**
 * Detects light-blue structural bar fill (#b6dde8 etc.) used as the bottom roster border.
 */
function isStructuralBlueFill(hex: string | undefined): boolean {
  if (!hex) return false;
  const rgb = parseHexToRgb(hex);
  if (!rgb) return false;
  const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  return h >= 175 && h <= 225 && s >= 0.25 && l >= 0.65 && l <= 0.92;
}

export function parseWaiverAndName(raw: string): {
  name: string;
  waiverStatus: WaiverStatus;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { name: '', waiverStatus: 'unknown' };
  }

  let waiverStatus: WaiverStatus = 'unknown';
  if (/^[✅✔☑✓]/u.test(trimmed)) {
    waiverStatus = 'signed';
  } else if (/^[❌✖✗✘]/u.test(trimmed)) {
    waiverStatus = 'missing';
  }

  const name = trimmed
    .replace(/^[✅✔☑✓❌✖✗✘\uFE0F\s]+/u, '')
    .replace(/\s+/g, ' ')
    .trim();

  return { name, waiverStatus };
}

export function getAssignedLineNumber(label: string): 1 | 2 | 3 | null {
  const trimmed = (label || '').trim();
  if (!trimmed) return null;
  const match =
    trimmed.match(/\b(?:line|court)\s*([123])\b/i) ?? trimmed.match(/^#?([123])d?$/i);
  if (!match) return null;
  const n = Number(match[1]);
  return n === 1 || n === 2 || n === 3 ? n : null;
}

export const CONFIRMATION_MARKER_REGEX = /(?:[✓✔☑✅]|\(\s*confirmed\s*\)|\bconfirmed\b)/iu;

export function stripConfirmationMarkers(raw: string): string {
  return (raw || '')
    .replace(/[✓✔☑✅\uFE0F]/gu, '')
    .replace(/\(\s*confirmed\s*\)/gi, '')
    .replace(/\bconfirmed\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const WARNING_MARKER_REGEX = /⚠\uFE0F?/u;

export function stripWarningMarkers(raw: string): string {
  return (raw || '')
    .replace(/⚠\uFE0F?/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyAvailabilityCell(
  rawValue: string,
  bgHex: string
): AvailabilityCell {
  const trimmed = (rawValue || '').trim();
  const normalizedHex = (bgHex || '#ffffff').toLowerCase();
  const isScheduleChange = isYellowHighlight(normalizedHex);
  const isLineupHighlight = isGreenHighlight(normalizedHex);

  if (!trimmed) {
    return {
      rawValue: '',
      status: isLineupHighlight ? 'assigned' : 'available',
      label: isLineupHighlight ? 'Playing' : '',
      bgHex: normalizedHex,
      isScheduleChange,
      isLineupHighlight,
      isTentativeLineup: false,
      isConfirmed: false,
      hasWarning: false,
    };
  }

  const lower = trimmed.toLowerCase();
  let status: AvailabilityStatus = 'assigned';
  let label = trimmed;

  if (
    lower === 'x' ||
    lower === 'no' ||
    lower === 'out' ||
    lower === 'n/a' ||
    lower === 'unavailable' ||
    /^x[\s\-:(]/i.test(trimmed)
  ) {
    status = 'unavailable';
    label = 'X';
  } else if (
    lower === '?' ||
    lower === 'maybe' ||
    lower === 'tentative' ||
    lower === 'tbd' ||
    lower.startsWith('?') ||
    /^if\s+needed\b/i.test(trimmed)
  ) {
    status = 'tentative';
    label = '?';
  } else if (lower === 'yes' || lower === 'avail' || lower === 'available' || lower === 'ok') {
    status = 'available';
    label = 'Available';
  }

  const isConfirmed = status === 'assigned' && CONFIRMATION_MARKER_REGEX.test(trimmed);
  if (isConfirmed) {
    label = stripConfirmationMarkers(trimmed) || 'Playing';
  }

  const hasWarning = status === 'assigned' && WARNING_MARKER_REGEX.test(trimmed);
  if (hasWarning) {
    label = stripWarningMarkers(label) || 'Playing';
  }

  const isTentativeLineup = status === 'assigned' && /\?$/.test(label);
  if (isTentativeLineup) {
    label = label.replace(/\s*\?+$/, '').trim() || 'Playing';
  }

  return {
    rawValue: trimmed,
    status,
    label,
    bgHex: normalizedHex,
    isScheduleChange,
    isLineupHighlight,
    isTentativeLineup,
    isConfirmed,
    hasWarning,
  };
}

export function inferSeasonYear(title: string, fallbackYear: number): number {
  const match = title.match(/\b(20\d{2})\b/);
  return match ? Number(match[1]) : fallbackYear;
}

export function getTodayIsoInTimeZone(timeZone: string, now: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback to UTC ISO date if timezone identifier is unrecognized
  }
  return now.toISOString().slice(0, 10);
}

export function parseDateLabelToParts(
  label: string
): { month: number; day: number; explicitYear?: number } | null {
  const cleaned = (label || '').trim();
  if (!cleaned) return null;

  // ISO format: 2027-01-03
  const iso = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    return {
      explicitYear: Number(iso[1]),
      month: Number(iso[2]),
      day: Number(iso[3]),
    };
  }

  // Day-Mon(-Year): 3-Jan, 3 Jan, 3-Jan-2027, 3-Jan-27
  const dmy = cleaned.match(/^(\d{1,2})[\s\-/]+([A-Za-z]+)(?:[\s\-/]+(\d{2,4}))?$/);
  if (dmy) {
    const month = MONTH_MAP[dmy[2].toLowerCase()];
    const day = Number(dmy[1]);
    if (month && day >= 1 && day <= 31) {
      let explicitYear: number | undefined;
      if (dmy[3]) {
        const y = Number(dmy[3]);
        explicitYear = y < 100 ? 2000 + y : y;
      }
      return { month, day, explicitYear };
    }
  }

  // Mon-Day(, Year): Jan 3, Jan-3, Jan 3, 2027
  const mdy = cleaned.match(/^([A-Za-z]+)[\s\-/]+(\d{1,2})(?:[,\s\-/]+(\d{2,4}))?$/);
  if (mdy) {
    const month = MONTH_MAP[mdy[1].toLowerCase()];
    const day = Number(mdy[2]);
    if (month && day >= 1 && day <= 31) {
      let explicitYear: number | undefined;
      if (mdy[3]) {
        const y = Number(mdy[3]);
        explicitYear = y < 100 ? 2000 + y : y;
      }
      return { month, day, explicitYear };
    }
  }

  // Numeric M/D or M/D/YYYY
  const numeric = cleaned.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  if (numeric) {
    const month = Number(numeric[1]);
    const day = Number(numeric[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      let explicitYear: number | undefined;
      if (numeric[3]) {
        const y = Number(numeric[3]);
        explicitYear = y < 100 ? 2000 + y : y;
      }
      return { month, day, explicitYear };
    }
  }

  return null;
}

function formatWeekdayFromIso(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(utcDate);
}

function getCell(grid: string[][], row: number, col: number): string {
  if (row < 0 || row >= grid.length) return '';
  const r = grid[row];
  if (!r || col < 0 || col >= r.length) return '';
  return r[col] ?? '';
}

function isRowAllEmpty(row: string[] | undefined): boolean {
  if (!row || row.length === 0) return true;
  return row.every((cell) => !(cell || '').trim());
}

function parseWaiverStatusValue(raw: string): { status: WaiverStatus; label: string } {
  const trimmed = (raw || '').trim();
  const lower = trimmed.toLowerCase();

  if (
    /^[✅✔☑✓]/u.test(trimmed) ||
    lower === 'signed' ||
    lower === 'yes' ||
    lower === 'y' ||
    lower === 'true' ||
    lower === 'done' ||
    lower === 'complete' ||
    lower === 'completed' ||
    lower === 'submitted' ||
    lower === 'ok'
  ) {
    return { status: 'signed', label: 'Signed' };
  }

  if (
    !trimmed ||
    /^[❌✖✗✘]/u.test(trimmed) ||
    lower === 'pending' ||
    lower === 'no' ||
    lower === 'n' ||
    lower === 'false' ||
    lower === 'missing' ||
    lower === 'needed' ||
    lower === 'incomplete'
  ) {
    return { status: 'missing', label: 'Pending' };
  }

  return { status: 'unknown', label: trimmed };
}

function parseAvailabilitySubmissionValue(raw: string): {
  status: AvailabilitySubmissionStatus;
  label: string;
} {
  const trimmed = (raw || '').trim();
  const lower = trimmed.toLowerCase();

  if (
    /^[✅✔☑✓]/u.test(trimmed) ||
    lower === 'sent' ||
    lower === 'submitted' ||
    lower === 'received' ||
    lower === 'yes' ||
    lower === 'y' ||
    lower === 'true' ||
    lower === 'done' ||
    lower === 'complete' ||
    lower === 'completed' ||
    lower === 'ok'
  ) {
    return { status: 'sent', label: 'Sent' };
  }

  if (
    /^[⏳🟡⚠]/u.test(trimmed) ||
    lower === 'partial' ||
    lower.startsWith('partial') ||
    lower === 'in progress'
  ) {
    const cleaned = trimmed.replace(/^[⏳🟡⚠\uFE0F\s]+/u, '').trim();
    return { status: 'partial', label: cleaned || 'Partial' };
  }

  if (
    !trimmed ||
    /^[❌✖✗✘]/u.test(trimmed) ||
    lower === 'pending' ||
    lower === 'no' ||
    lower === 'n' ||
    lower === 'false' ||
    lower === 'missing' ||
    lower === 'needed' ||
    lower === 'not sent' ||
    lower === 'incomplete'
  ) {
    return { status: 'pending', label: 'Pending' };
  }

  return { status: 'unknown', label: trimmed };
}

function parseGroupLabel(raw: string): PlayerGroup {
  const lower = (raw || '').trim().toLowerCase();
  if (lower.startsWith('w') || lower.startsWith('f')) return 'women';
  if (lower.startsWith('m')) return 'men';
  return 'other';
}

export function parseWaiversSheet(
  waiversData: RawWaiversData | null | undefined,
  fallbackPlayers: PlayerRow[]
): { entries: WaiverEntry[]; hasWaiversSheet: boolean } {
  if (waiversData && waiversData.rows && waiversData.rows.length > 0) {
    const rows = waiversData.rows;
    let headerIdx = -1;
    let groupCol = -1;
    let rankCol = -1;
    let nameCol = -1;
    let statusCol = -1;
    let availabilityCol = -1;
    let notesCol = -1;

    const maxScan = Math.min(rows.length, 6);
    for (let r = 0; r < maxScan; r++) {
      const cells = (rows[r] || []).map((c) => (c || '').trim().toLowerCase());
      const nonEmptyCount = cells.filter(Boolean).length;
      if (nonEmptyCount < 2) continue;

      const foundName = cells.findIndex((c) => c === 'name' || c === 'player' || c === 'player name');
      const foundStatus = cells.findIndex(
        (c) => c === 'waiver' || c === 'waiver status' || c === 'status' || c === 'signed'
      );
      if (foundName !== -1 || foundStatus !== -1) {
        headerIdx = r;
        groupCol = cells.findIndex((c) => c === 'group' || c === 'gender' || c === 'division');
        rankCol = cells.findIndex((c) => c === 'rank' || c === 'ntrp' || c === 'rating');
        nameCol = foundName !== -1 ? foundName : 2;
        statusCol = foundStatus !== -1 ? foundStatus : nameCol + 1;
        availabilityCol = cells.findIndex(
          (c) =>
            c.includes('availability') ||
            c.includes('schedule') ||
            c === 'avail' ||
            c === 'avail.'
        );
        notesCol = cells.findIndex((c) => c.includes('note'));
        break;
      }
    }

    // Fallback column layout if header row was omitted: Group | Rank | Name | Waiver
    if (headerIdx === -1) {
      headerIdx = -1;
      groupCol = 0;
      rankCol = 1;
      nameCol = 2;
      statusCol = 3;
    }

    const entries: WaiverEntry[] = [];
    for (let r = headerIdx + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      if (isRowAllEmpty(row)) continue;

      const rawName = (row[nameCol] || '').trim();
      if (!rawName) continue;

      const { name, waiverStatus: inlineStatus } = parseWaiverAndName(rawName);
      if (!name) continue;

      const rawStatus = statusCol >= 0 ? (row[statusCol] || '').trim() : '';
      const parsedStatus = rawStatus
        ? parseWaiverStatusValue(rawStatus)
        : inlineStatus !== 'unknown'
          ? { status: inlineStatus, label: inlineStatus === 'signed' ? 'Signed' : 'Pending' }
          : { status: 'missing' as WaiverStatus, label: 'Pending' };

      const parsedAvailability =
        availabilityCol >= 0
          ? parseAvailabilitySubmissionValue(row[availabilityCol] || '')
          : { status: 'unknown' as AvailabilitySubmissionStatus, label: '' };

      const group = groupCol >= 0 ? parseGroupLabel(row[groupCol] || '') : 'other';
      const rank = rankCol >= 0 ? (row[rankCol] || '').trim() : '';
      const notes = notesCol >= 0 ? (row[notesCol] || '').trim() : '';

      entries.push({
        id: `waiver-${r}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        group,
        rank,
        name,
        status: parsedStatus.status,
        statusLabel: parsedStatus.label,
        availabilityStatus: parsedAvailability.status,
        availabilityLabel: parsedAvailability.label,
        notes,
      });
    }

    return { entries, hasWaiversSheet: true };
  }

  // Backward-compatible fallback if Apps Script hasn't been redeployed yet and Schedule still has emojis
  const hasInlineWaivers = fallbackPlayers.some((p) => p.waiverStatus !== 'unknown');
  const entries: WaiverEntry[] = hasInlineWaivers
    ? fallbackPlayers.map((p) => ({
        id: `waiver-fallback-${p.id}`,
        group: p.group,
        rank: p.rank,
        name: p.name,
        status: p.waiverStatus,
        statusLabel:
          p.waiverStatus === 'signed'
            ? 'Signed'
            : p.waiverStatus === 'missing'
              ? 'Pending'
              : 'Unknown',
        availabilityStatus: 'unknown' as AvailabilitySubmissionStatus,
        availabilityLabel: '',
        notes: '',
      }))
    : [];

  return { entries, hasWaiversSheet: false };
}

function parseIntOrNull(raw: string | undefined): number | null {
  const cleaned = (raw || '').trim().replace(/,/g, '');
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.round(num) : null;
}

function parseBallActionType(raw: string): { action: BallActionType; label: string } {
  const trimmed = (raw || '').trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes('issue') || lower.includes('initial') || lower.includes('handout')) {
    return { action: 'issued', label: trimmed || 'Issued' };
  }
  if (lower.includes('refill') || lower.includes('top up') || lower.includes('restock')) {
    return { action: 'refill', label: trimmed || 'Refill' };
  }
  if (lower.includes('used') || lower.includes('use') || lower.includes('match') || lower.includes('open')) {
    return { action: 'used', label: trimmed || 'Used' };
  }
  if (lower.includes('return')) {
    return { action: 'returned', label: trimmed || 'Returned' };
  }
  return { action: 'other', label: trimmed || 'Other' };
}

function deriveBallStockStatus(
  distributed: number,
  used: number,
  onHand: number,
  targetPerPlayer: number
): { status: BallStockStatus; statusLabel: string } {
  if (distributed === 0 && used === 0) {
    return { status: 'not_issued', statusLabel: 'Not Issued' };
  }
  if (onHand <= 0) {
    return { status: 'out', statusLabel: 'Out — Refill' };
  }
  if (onHand < targetPerPlayer) {
    return { status: 'low', statusLabel: 'Low — Refill' };
  }
  return { status: 'stocked', statusLabel: 'Stocked' };
}

export function parseBallsSheet(
  ballsData: RawBallsData | null | undefined
): { data: BallsTrackerData; hasBallsSheet: boolean } {
  if (!ballsData || !ballsData.rows || ballsData.rows.length === 0) {
    return {
      data: {
        targetPerPlayer: 2,
        startingStock: null,
        players: [],
        log: [],
      },
      hasBallsSheet: false,
    };
  }

  const rows = ballsData.rows;
  let targetPerPlayer = 2;
  let startingStock: number | null = null;

  const metaScanRows = Math.min(rows.length, 6);
  for (let r = 0; r < metaScanRows; r++) {
    const row = rows[r] || [];
    for (let c = 0; c < row.length - 1; c++) {
      const label = (row[c] || '').trim();
      if (!label) continue;
      if (/target/i.test(label)) {
        const parsed = parseIntOrNull(row[c + 1]);
        if (parsed !== null && parsed > 0) {
          targetPerPlayer = parsed;
        }
      } else if (/starting\s*stock|case\s*stock/i.test(label)) {
        const parsed = parseIntOrNull(row[c + 1]);
        if (parsed !== null && parsed >= 0) {
          startingStock = parsed;
        }
      }
    }
  }

  let summaryHeaderIdx = -1;
  let groupCol = -1;
  let rankCol = -1;
  let nameCol = -1;
  let distributedCol = -1;
  let usedCol = -1;
  let onHandCol = -1;
  let statusCol = -1;

  const headerScanRows = Math.min(rows.length, 8);
  for (let r = 0; r < headerScanRows; r++) {
    const cells = (rows[r] || []).map((c) => (c || '').trim().toLowerCase());
    const foundDistributed = cells.findIndex((c) => c.includes('distributed') || c.includes('issued'));
    const foundOnHand = cells.findIndex((c) => c === 'on hand' || c.includes('remaining') || c === 'balance');
    const foundUsed = cells.findIndex((c) => c === 'used');
    const metricAnchor = Math.max(foundDistributed, foundOnHand, foundUsed);
    if (metricAnchor === -1) continue;

    // Limit name/group/rank lookup to columns left of or adjacent to the summary metrics
    const searchLimit = Math.min(cells.length, metricAnchor + 2);
    const leftSlice = cells.slice(0, searchLimit);
    const foundName = leftSlice.findIndex((c) => c === 'name' || c === 'player' || c === 'player name');
    if (foundName === -1) continue;

    summaryHeaderIdx = r;
    nameCol = foundName;
    groupCol = leftSlice.findIndex((c) => c === 'group' || c === 'gender' || c === 'division');
    rankCol = leftSlice.findIndex((c) => c === 'rank' || c === 'ntrp' || c === 'rating');
    distributedCol = foundDistributed;
    usedCol = foundUsed;
    onHandCol = foundOnHand;
    statusCol = cells.findIndex((c, idx) => idx > foundName && idx <= metricAnchor + 2 && c === 'status');
    break;
  }

  const summaryRightEdge = Math.max(
    groupCol,
    rankCol,
    nameCol,
    distributedCol,
    usedCol,
    onHandCol,
    statusCol
  );

  // Locate side-by-side Activity Log headers strictly to the right of the summary table
  let logHeaderIdx = -1;
  let logDateCol = -1;
  let logPlayerCol = -1;
  let logActionCol = -1;
  let logQtyCol = -1;
  let logNotesCol = -1;

  const logStartCol = summaryRightEdge >= 0 ? summaryRightEdge + 1 : 0;
  for (let r = 0; r < headerScanRows; r++) {
    const cells = (rows[r] || []).map((c) => (c || '').trim().toLowerCase());
    const foundAction = cells.findIndex((c, idx) => idx >= logStartCol && c === 'action');
    if (foundAction === -1) continue;

    logHeaderIdx = r;
    logActionCol = foundAction;
    logDateCol = cells.findIndex((c, idx) => idx >= logStartCol && c === 'date');
    logPlayerCol = cells.findIndex(
      (c, idx) => idx >= logStartCol && (c === 'player' || c === 'name' || c === 'player name')
    );
    logQtyCol = cells.findIndex(
      (c, idx) => idx >= logStartCol && (c === 'qty' || c === 'quantity' || c === 'count')
    );
    logNotesCol = cells.findIndex(
      (c, idx) => idx >= logStartCol && (c.includes('note') || c.includes('match'))
    );
    break;
  }

  const players: PlayerBallBalance[] = [];
  if (summaryHeaderIdx !== -1 && nameCol !== -1) {
    for (let r = summaryHeaderIdx + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const groupRaw = groupCol >= 0 ? (row[groupCol] || '').trim() : '';
      const nameRaw = (row[nameCol] || '').trim();
      if (groupRaw.toLowerCase() === 'total' || nameRaw.toLowerCase() === 'total') {
        break;
      }
      if (!nameRaw) continue;

      const group = groupCol >= 0 ? parseGroupLabel(groupRaw) : 'other';
      const rank = rankCol >= 0 ? (row[rankCol] || '').trim() : '';
      const distributed = (distributedCol >= 0 ? parseIntOrNull(row[distributedCol]) : null) ?? 0;
      const used = (usedCol >= 0 ? parseIntOrNull(row[usedCol]) : null) ?? 0;
      const parsedOnHand = onHandCol >= 0 ? parseIntOrNull(row[onHandCol]) : null;
      const onHand = parsedOnHand !== null ? parsedOnHand : distributed - used;
      const { status, statusLabel } = deriveBallStockStatus(
        distributed,
        used,
        onHand,
        targetPerPlayer
      );

      players.push({
        id: `ball-${r}-${nameRaw.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        group,
        rank,
        name: nameRaw,
        distributed,
        used,
        onHand,
        status,
        statusLabel,
      });
    }
  }

  const log: BallLogEntry[] = [];
  if (logHeaderIdx !== -1 && logActionCol !== -1) {
    for (let r = logHeaderIdx + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const playerName = logPlayerCol >= 0 ? (row[logPlayerCol] || '').trim() : '';
      const actionRaw = (row[logActionCol] || '').trim();
      if (!playerName && !actionRaw) continue;

      const date = logDateCol >= 0 ? (row[logDateCol] || '').trim() : '';
      const { action, label: actionLabel } = parseBallActionType(actionRaw);
      const parsedQty = logQtyCol >= 0 ? parseIntOrNull(row[logQtyCol]) : null;
      const qty = parsedQty !== null ? parsedQty : 1;
      const notes = logNotesCol >= 0 ? (row[logNotesCol] || '').trim() : '';

      log.push({
        id: `ball-log-${r}`,
        date,
        playerName,
        action,
        actionLabel,
        qty,
        notes,
      });
    }
  }

  return {
    data: {
      targetPerPlayer,
      startingStock,
      players,
      log,
    },
    hasBallsSheet: true,
  };
}

export function parseMatchVenueType(
  location: string,
  isBye = false
): MatchVenueType {
  if (isBye) return 'unknown';
  const cleaned = (location || '').trim();
  if (!cleaned) return 'unknown';
  if (/\bhome\b|\(\s*h\s*\)/i.test(cleaned)) return 'home';
  if (/\baway\b|\(\s*a\s*\)|^@\s*/i.test(cleaned)) return 'away';
  return 'unknown';
}

export function formatCourtsLabel(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^(?:courts?|cts?\.?)\b/i.test(trimmed)) return trimmed;
  if (!/\d/.test(trimmed)) return trimmed;
  if (/[,&/\-+]|\band\b/i.test(trimmed)) return `Cts ${trimmed}`;
  return `Ct ${trimmed}`;
}

export function parseSchedulePayload(
  payload: RawSheetPayload,
  now: Date = new Date()
): ParsedSchedule {
  const rows = payload.rows || [];
  const backgrounds = payload.backgrounds || [];
  const timeZone = payload.timeZone || 'Pacific/Honolulu';

  const title = getCell(rows, 0, 0).trim() || 'Team Schedule';
  const seasonYear = inferSeasonYear(title, now.getFullYear());

  let captainName = '';
  let dateRowIdx = -1;
  let timeRowIdx = -1;
  let vsTeamRowIdx = -1;
  let locationRowIdx = -1;
  let courtsRowIdx = -1;
  let headerRowIdx = -1;

  // Scan top header region (first 12 rows max) dynamically by labels.
  // Phone numbers and opposing captain info are intentionally ignored.
  const maxHeaderScan = Math.min(rows.length, 12);
  for (let r = 0; r < maxHeaderScan; r++) {
    const colA = getCell(rows, r, 0).trim().toLowerCase();
    const colB = getCell(rows, r, 1).trim().toLowerCase();
    const colC = getCell(rows, r, 2).trim().toLowerCase();

    if (colA === 'captain' && !captainName) {
      captainName = getCell(rows, r, 1).trim();
    }
    if (colC === 'date' && dateRowIdx === -1) {
      dateRowIdx = r;
    }
    if (colC === 'time' && timeRowIdx === -1) {
      timeRowIdx = r;
    }
    if ((colC.includes('vs') || colC.includes('opponent')) && vsTeamRowIdx === -1) {
      vsTeamRowIdx = r;
    }
    if (colC.includes('location') && locationRowIdx === -1) {
      locationRowIdx = r;
    }
    if (colC.includes('court') && courtsRowIdx === -1) {
      courtsRowIdx = r;
    }
    if ((colA === 'rank' || colB.includes('waiver') || colB.includes('name')) && headerRowIdx === -1) {
      headerRowIdx = r;
    }
  }

  // Fallbacks matching the canonical Schedule sheet layout
  if (dateRowIdx === -1) dateRowIdx = 1;
  if (timeRowIdx === -1) timeRowIdx = 2;
  if (vsTeamRowIdx === -1) vsTeamRowIdx = 3;
  if (locationRowIdx === -1) locationRowIdx = 5;
  if (headerRowIdx === -1) headerRowIdx = locationRowIdx;
  headerRowIdx = Math.max(headerRowIdx, locationRowIdx, courtsRowIdx);

  // Determine how many match columns exist starting at column index 3 (column D)
  const matchColStart = 3;
  const maxCols = Math.max(
    rows[dateRowIdx]?.length || 0,
    rows[timeRowIdx]?.length || 0,
    rows[vsTeamRowIdx]?.length || 0,
    rows[locationRowIdx]?.length || 0,
    courtsRowIdx >= 0 ? rows[courtsRowIdx]?.length || 0 : 0
  );

  const todayIso = getTodayIsoInTimeZone(timeZone, now);
  const matches: MatchColumn[] = [];
  let runningYear = seasonYear;
  let prevMonth = 0;
  let regularMatchCount = 0;

  for (let c = matchColStart; c < maxCols; c++) {
    const dateLabel = getCell(rows, dateRowIdx, c).trim();
    const time = getCell(rows, timeRowIdx, c).trim();
    const vsTeam = getCell(rows, vsTeamRowIdx, c).trim();
    const location = getCell(rows, locationRowIdx, c).trim();
    const courts = courtsRowIdx >= 0 ? getCell(rows, courtsRowIdx, c).trim() : '';

    // Stop or skip completely empty trailing columns
    if (!dateLabel && !time && !vsTeam && !location && !courts) {
      continue;
    }

    const dateBg = getCell(backgrounds, dateRowIdx, c).toLowerCase() || '#ffffff';
    const timeBg = getCell(backgrounds, timeRowIdx, c).toLowerCase() || '#ffffff';
    const vsTeamBg = getCell(backgrounds, vsTeamRowIdx, c).toLowerCase() || '#ffffff';
    const locationBg = getCell(backgrounds, locationRowIdx, c).toLowerCase() || '#ffffff';
    const courtsBg =
      courtsRowIdx >= 0
        ? getCell(backgrounds, courtsRowIdx, c).toLowerCase() || '#ffffff'
        : '#ffffff';

    const changedFields: string[] = [];
    if (isYellowHighlight(dateBg)) changedFields.push('Date');
    if (isYellowHighlight(timeBg)) changedFields.push('Time');
    if (isYellowHighlight(vsTeamBg)) changedFields.push('Opponent');
    if (isYellowHighlight(locationBg)) changedFields.push('Location');
    if (courtsRowIdx >= 0 && isYellowHighlight(courtsBg)) changedFields.push('Courts');

    let isoDate: string | null = null;
    let weekdayLabel = '';
    const dateParts = parseDateLabelToParts(dateLabel);
    if (dateParts) {
      if (prevMonth > 0 && dateParts.month < prevMonth && !dateParts.explicitYear) {
        runningYear += 1;
      }
      prevMonth = dateParts.month;
      // Prefer seasonYear from title when no explicit 4-digit year is in the display string
      const effectiveYear = dateParts.explicitYear ?? runningYear;
      const mm = String(dateParts.month).padStart(2, '0');
      const dd = String(dateParts.day).padStart(2, '0');
      isoDate = `${effectiveYear}-${mm}-${dd}`;
      weekdayLabel = formatWeekdayFromIso(isoDate);
    }

    const isPast = isoDate !== null ? isoDate < todayIso : false;
    const isToday = isoDate !== null ? isoDate === todayIso : false;
    const isBye = /^(bye|off|no\s*match|holiday)$/i.test(vsTeam);
    let half: SeasonHalf = 'other';
    if (!isBye && Boolean(vsTeam) && !/playoff/i.test(vsTeam)) {
      regularMatchCount += 1;
      if (isoDate !== null && seasonYear === 2027) {
        half = isoDate < '2027-02-06' ? 'first' : regularMatchCount <= 8 ? 'second' : 'other';
      } else {
        half = regularMatchCount <= 4 ? 'first' : regularMatchCount <= 8 ? 'second' : 'other';
      }
    }

    matches.push({
      colIndex: c,
      dateLabel: dateLabel || `Week ${matches.length + 1}`,
      isoDate,
      weekdayLabel,
      time,
      vsTeam,
      location,
      courts,
      venueType: parseMatchVenueType(location, isBye),
      hasScheduleChange: changedFields.length > 0,
      changedFields,
      cellBackgrounds: {
        date: dateBg,
        time: timeBg,
        vsTeam: vsTeamBg,
        location: locationBg,
        courts: courtsBg,
      },
      isPast,
      isToday,
      isNext: false,
      isBye,
      half,
      isTentativeMatch: false,
    });
  }

  // Flag the next upcoming match (non-BYE preferred, else first upcoming)
  const upcomingNonBye = matches.find((m) => !m.isPast && !m.isBye);
  const upcomingAny = matches.find((m) => !m.isPast);
  const nextMatch = upcomingNonBye || upcomingAny;
  if (nextMatch) {
    nextMatch.isNext = true;
  }

  // Parse players & legend below headerRowIdx
  const players: PlayerRow[] = [];
  const legend: LegendItem[] = [];
  let currentGroup: PlayerGroup = 'women';
  let sawWomenPlayers = false;
  let inLegend = false;

  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const colA = getCell(rows, r, 0).trim();
    const colB = getCell(rows, r, 1).trim();
    const bgA = getCell(backgrounds, r, 0).toLowerCase() || '#ffffff';
    const bgB = getCell(backgrounds, r, 1).toLowerCase() || '#ffffff';

    // Detect legend entry (e.g. "X = Not available", "Yellow = Schedule change")
    const looksLikeLegend =
      (!colB && colA.includes('=')) ||
      (!colB && /^(note|legend|yellow|green|red|x\s*=)/i.test(colA));

    if (looksLikeLegend) {
      inLegend = true;
    }

    if (inLegend) {
      const text = [colA, colB].filter(Boolean).join(' ').trim();
      if (text) {
        const isYellow = isYellowHighlight(bgA) || isYellowHighlight(bgB);
        legend.push({
          text,
          bgHex: isYellow ? (isYellowHighlight(bgA) ? bgA : bgB) : '#ffffff',
          isYellow,
        });
      }
      continue;
    }

    // Check empty/divider rows
    if (isRowAllEmpty(row)) {
      // Bottom blue divider bar signals end of roster -> everything after is legend
      if (isStructuralBlueFill(bgA) || isStructuralBlueFill(bgB)) {
        inLegend = true;
      } else if (sawWomenPlayers && currentGroup === 'women') {
        currentGroup = 'men';
      }
      continue;
    }

    // Player row: normally has name in col B (and rank in col A)
    if (!colB) {
      // Fallback: if col A has non-numeric note without col B, treat as legend
      if (colA && !/^\d+(\.\d+)?$/.test(colA)) {
        inLegend = true;
        legend.push({
          text: colA,
          bgHex: bgA,
          isYellow: isYellowHighlight(bgA),
        });
      }
      continue;
    }

    const { name, waiverStatus } = parseWaiverAndName(colB);
    if (!name) continue;

    if (currentGroup === 'women') {
      sawWomenPlayers = true;
    }

    const cells: Record<number, AvailabilityCell> = {};
    for (const match of matches) {
      const rawCell = getCell(rows, r, match.colIndex);
      const cellBg = getCell(backgrounds, r, match.colIndex);
      cells[match.colIndex] = classifyAvailabilityCell(rawCell, cellBg);
    }

    const firstHalfMatches = matches.filter(
      (m) => m.half === 'first' && cells[m.colIndex]?.status === 'assigned'
    ).length;
    const secondHalfMatches = matches.filter(
      (m) => m.half === 'second' && cells[m.colIndex]?.status === 'assigned'
    ).length;
    const assignedCellCount = matches.filter(
      (m) => cells[m.colIndex]?.status === 'assigned'
    ).length;
    const colC = getCell(rows, r, 2).trim();
    const parsedColC = parseIntOrNull(colC);
    const scheduledMatches =
      assignedCellCount > 0
        ? assignedCellCount
        : parsedColC !== null && parsedColC >= 0
          ? parsedColC
          : 0;

    players.push({
      id: `player-${r}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      rowIndex: r,
      group: currentGroup,
      rank: colA,
      name,
      rawName: colB,
      waiverStatus,
      firstHalfMatches,
      secondHalfMatches,
      scheduledMatches,
      cells,
    });
  }

  for (const match of matches) {
    match.isTentativeMatch = players.some(
      (p) => Boolean(p.cells[match.colIndex]?.isTentativeLineup)
    );
  }

  const { entries: waivers, hasWaiversSheet } = parseWaiversSheet(payload.waivers, players);
  const { data: balls, hasBallsSheet } = parseBallsSheet(payload.balls);

  return {
    title,
    seasonYear,
    captainName,
    matches,
    players,
    waivers,
    hasWaiversSheet,
    balls,
    hasBallsSheet,
    legend,
    updatedAt: payload.updatedAt,
    timeZone,
    sheetName: payload.sheetName || 'Schedule',
  };
}

export function getMatchAvailabilitySummary(
  players: PlayerRow[],
  colIndex: number
): {
  womenAvailable: number;
  womenTotal: number;
  menAvailable: number;
  menTotal: number;
  totalUnavailable: number;
  assignedCount: number;
} {
  let womenAvailable = 0;
  let womenTotal = 0;
  let menAvailable = 0;
  let menTotal = 0;
  let totalUnavailable = 0;
  let assignedCount = 0;

  for (const player of players) {
    const cell = player.cells[colIndex];
    const isAvail = !cell || cell.status === 'available' || cell.status === 'assigned';
    if (cell?.status === 'unavailable') totalUnavailable += 1;
    if (cell?.status === 'assigned') assignedCount += 1;

    if (player.group === 'women') {
      womenTotal += 1;
      if (isAvail) womenAvailable += 1;
    } else if (player.group === 'men') {
      menTotal += 1;
      if (isAvail) menAvailable += 1;
    }
  }

  return {
    womenAvailable,
    womenTotal,
    menAvailable,
    menTotal,
    totalUnavailable,
    assignedCount,
  };
}

export function getMatchConfirmationSummary(
  players: PlayerRow[],
  colIndex: number
): MatchConfirmationSummary {
  const confirmed: PlayerRow[] = [];
  const pending: PlayerRow[] = [];

  for (const player of players) {
    const cell = player.cells[colIndex];
    if (cell?.status !== 'assigned') continue;
    if (cell.isConfirmed) {
      confirmed.push(player);
    } else {
      pending.push(player);
    }
  }

  const totalAssigned = confirmed.length + pending.length;
  return {
    confirmed,
    pending,
    totalAssigned,
    confirmedCount: confirmed.length,
    pendingCount: pending.length,
    allConfirmed: totalAssigned > 0 && pending.length === 0,
  };
}

/**
 * Trims trailing post-season columns (BYEs, Make-up, and Playoffs after the last regular-season
 * match) when no lineups are assigned in them, keeping the website schedule focused and printable.
 */
export function getVisibleScheduleMatches(
  matches: MatchColumn[],
  players: PlayerRow[]
): MatchColumn[] {
  const isPostSeasonSpacer = (match: MatchColumn): boolean =>
    match.isBye || /\b(playoffs?|make[\s-]*up)\b/i.test(match.vsTeam);

  const hasAssignedLineup = (colIndex: number): boolean =>
    players.some((p) => p.cells[colIndex]?.status === 'assigned');

  let end = matches.length;
  while (end > 0) {
    const tail = matches[end - 1];
    if (isPostSeasonSpacer(tail) && !hasAssignedLineup(tail.colIndex)) {
      end -= 1;
    } else {
      break;
    }
  }

  return end === 0 ? matches : matches.slice(0, end);
}
