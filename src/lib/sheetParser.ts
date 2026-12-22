import type {
  AvailabilityCell,
  AvailabilityStatus,
  AvailabilitySubmissionStatus,
  LegendItem,
  LineWinPct,
  MatchColumn,
  MatchupTier,
  ParsedMatchups,
  ParsedSchedule,
  PlayerGroup,
  PlayerRow,
  RawMatchupsData,
  RawSheetPayload,
  RawWaiversData,
  SuggestedLineup,
  SuggestedLineupCourt,
  TeamMatchupEntry,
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
    label = lower === 'x' ? 'X' : trimmed;
  } else if (
    lower === '?' ||
    lower === 'maybe' ||
    lower === 'tentative' ||
    lower === 'tbd' ||
    lower.startsWith('?')
  ) {
    status = 'tentative';
    label = trimmed;
  } else if (lower === 'yes' || lower === 'avail' || lower === 'available' || lower === 'ok') {
    status = 'available';
    label = 'Available';
  }

  return {
    rawValue: trimmed,
    status,
    label,
    bgHex: normalizedHex,
    isScheduleChange,
    isLineupHighlight,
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

function classifyMatchupTier(outlook: string, winPct: number | null): MatchupTier {
  const lower = outlook.trim().toLowerCase();
  if (lower.includes('strong')) return 'strong-favorite';
  if (lower.includes('favorite') || lower.includes('favorable')) return 'favorite';
  if (lower.includes('toss') || lower.includes('50')) return 'toss-up';
  if (lower.includes('underdog') || lower.includes('tough')) return 'underdog';

  if (winPct !== null) {
    if (winPct >= 68) return 'strong-favorite';
    if (winPct >= 57) return 'favorite';
    if (winPct >= 45) return 'toss-up';
    return 'underdog';
  }
  return 'other';
}

export function parseSuggestedLineup(raw: string): SuggestedLineup {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { raw: '', courts: [], winPctLabel: '' };
  }

  let body = trimmed;
  let winPctLabel = '';
  const trailingPct = body.match(/\s*\((\d{1,3}(?:\.\d+)?%)\)\s*$/);
  if (trailingPct) {
    winPctLabel = trailingPct[1];
    body = body.slice(0, trailingPct.index).trim();
  }

  const segments = body
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  const courts: SuggestedLineupCourt[] = [];
  for (const seg of segments) {
    const match = seg.match(/^(#?\d[A-Za-z]?|Line\s*\d)\s*:\s*(.+)$/i);
    if (match) {
      courts.push({
        court: match[1].trim(),
        pair: match[2].trim(),
      });
    }
  }

  return {
    raw: trimmed,
    courts,
    winPctLabel,
  };
}

export function parseMatchupsSheet(
  matchupsData: RawMatchupsData | null | undefined
): { matchups: ParsedMatchups | null; hasMatchupsSheet: boolean } {
  if (!matchupsData || !matchupsData.rows || matchupsData.rows.length === 0) {
    return { matchups: null, hasMatchupsSheet: false };
  }

  const rows = matchupsData.rows;
  let headerIdx = -1;
  let rankCol = -1;
  let oppCol = -1;
  let outlookCol = -1;
  let winPctCol = -1;
  let expCourtsCol = -1;
  let styleCol = -1;
  let keyPairsCol = -1;
  let aTeamCol = -1;
  let rotationCol = -1;
  let planCol = -1;

  const maxScan = Math.min(rows.length, 8);
  for (let r = 0; r < maxScan; r++) {
    const cells = (rows[r] || []).map((c) => (c || '').trim().toLowerCase());
    if (cells.filter(Boolean).length < 3) continue;

    const foundOpp = cells.findIndex((c) => c === 'opponent' || c === 'opponent team' || c === 'team');
    if (foundOpp !== -1) {
      headerIdx = r;
      rankCol = cells.findIndex((c) => c.includes('rank'));
      oppCol = foundOpp;
      outlookCol = cells.findIndex((c) => c.includes('outlook'));
      winPctCol = cells.findIndex((c) => c.includes('win %') || c.includes('win%'));
      expCourtsCol = cells.findIndex((c) => c.includes('exp') && c.includes('court'));
      styleCol = cells.findIndex((c) => c.includes('style'));
      keyPairsCol = cells.findIndex((c) => c.includes('pair') || c.includes('watch'));
      aTeamCol = cells.findIndex((c) => c.includes('a-team') || c.includes('suggested') || c.includes('optimal'));
      rotationCol = cells.findIndex((c) => c.includes('rotation'));
      planCol = cells.findIndex((c) => c.includes('plan') || c.includes('tip') || c.includes('note'));
      break;
    }
  }

  // Fallback canonical column order if header row was omitted
  if (headerIdx === -1) {
    rankCol = 0;
    oppCol = 1;
    outlookCol = 2;
    winPctCol = 3;
    expCourtsCol = 4;
    styleCol = 5;
    keyPairsCol = 6;
    aTeamCol = 7;
    rotationCol = 8;
    planCol = 9;
  }

  const title = headerIdx > 0 ? getCell(rows, 0, 0).trim() : '';
  const summary = headerIdx > 1 ? getCell(rows, 1, 0).trim() : '';

  const entries: TeamMatchupEntry[] = [];
  for (let r = headerIdx + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    if (isRowAllEmpty(row)) continue;

    const opponent = oppCol >= 0 ? (row[oppCol] || '').trim() : '';
    if (!opponent) continue;

    const powerRankLabel = rankCol >= 0 ? (row[rankCol] || '').trim() : '';
    const rankNumMatch = powerRankLabel.match(/\d+/);
    const powerRank = rankNumMatch ? Number.parseInt(rankNumMatch[0], 10) : null;

    const outlook = outlookCol >= 0 ? (row[outlookCol] || '').trim() : '';
    const winPctLabel = winPctCol >= 0 ? (row[winPctCol] || '').trim() : '';
    const winPctMatch = winPctLabel.match(/\d+(?:\.\d+)?/);
    const winPct = winPctMatch ? Number.parseFloat(winPctMatch[0]) : null;

    const expCourtsLabel = expCourtsCol >= 0 ? (row[expCourtsCol] || '').trim() : '';
    const oppStyle = styleCol >= 0 ? (row[styleCol] || '').trim() : '';
    const keyPairsRaw = keyPairsCol >= 0 ? (row[keyPairsCol] || '').trim() : '';
    const keyPairs = keyPairsRaw
      ? keyPairsRaw
          .split(/\s*;\s*/)
          .map((p) => p.trim())
          .filter(Boolean)
      : [];

    const aTeamRaw = aTeamCol >= 0 ? (row[aTeamCol] || '').trim() : '';
    const rotationRaw = rotationCol >= 0 ? (row[rotationCol] || '').trim() : '';
    const gamePlan = planCol >= 0 ? (row[planCol] || '').trim() : '';
    const isTwoLineAlert = /\b2l\b|2\s*lines/i.test(`${powerRankLabel} ${oppStyle}`);

    entries.push({
      id: `matchup-${r}-${opponent.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      powerRank,
      powerRankLabel,
      opponent,
      outlook: outlook || 'Matchup',
      tier: classifyMatchupTier(outlook, winPct),
      winPct,
      winPctLabel,
      expCourtsLabel,
      oppStyle,
      keyPairs,
      aTeamLineup: parseSuggestedLineup(aTeamRaw),
      rotationLineup: parseSuggestedLineup(rotationRaw),
      gamePlan,
      isTwoLineAlert,
    });
  }

  return {
    matchups: {
      title: title || 'Team Matchups & Suggested Lineups',
      summary,
      entries,
    },
    hasMatchupsSheet: true,
  };
}

const PHONE_REGEX = /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;

export function parseOppCaptainCell(raw: string): { name: string; phone: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { name: '', phone: '' };
  }

  const phoneMatch = trimmed.match(PHONE_REGEX);
  const phone = phoneMatch ? phoneMatch[0].trim() : '';

  const withoutPhone = phone ? trimmed.replace(phoneMatch![0], ' ') : trimmed;
  const name = withoutPhone
    .replace(/[\r\n]+/g, ' ')
    .replace(/\(\s*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s·•|\-:.,/()]+|[\s·•|\-:.,/()]+$/g, '')
    .trim();

  return { name, phone };
}

function normalizeTeamName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function findMatchingMatchup(
  vsTeam: string,
  entries: TeamMatchupEntry[]
): TeamMatchupEntry | null {
  const vs = normalizeTeamName(vsTeam);
  if (!vs) return null;

  const exact = entries.find((entry) => normalizeTeamName(entry.opponent) === vs);
  if (exact) return exact;

  return (
    entries.find((entry) => {
      const target = normalizeTeamName(entry.opponent);
      return Boolean(target && (vs.includes(target) || target.includes(vs)));
    }) ?? null
  );
}

function inferLineTier(pct: number): MatchupTier {
  if (pct >= 60) return 'strong-favorite';
  if (pct >= 53) return 'favorite';
  if (pct >= 45) return 'toss-up';
  return 'underdog';
}

export function parseLineWinPcts(raw: string): LineWinPct[] {
  const trimmed = (raw || '').trim();
  if (!trimmed) return [];

  const results: LineWinPct[] = [];
  const regex = /(?:line|l)\s*([123])\s*[:\-]?\s*(\d+(?:\.\d+)?%\*?)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(trimmed)) !== null) {
    const lineNum = Number(match[1]);
    if (lineNum !== 1 && lineNum !== 2 && lineNum !== 3) continue;
    const label = match[2].trim();
    const numMatch = label.match(/(\d+(?:\.\d+)?)/);
    const pct = numMatch ? Number.parseFloat(numMatch[1]) : null;
    results.push({
      lineNumber: lineNum,
      label,
      winPct: pct !== null && !Number.isNaN(pct) ? pct : null,
      tier: pct !== null && !Number.isNaN(pct) ? inferLineTier(pct) : null,
    });
  }

  return results.sort((a, b) => a.lineNumber - b.lineNumber);
}

function inferTierFromWinPct(pct: number): MatchupTier {
  if (pct >= 70) return 'strong-favorite';
  if (pct >= 56) return 'favorite';
  if (pct >= 45) return 'toss-up';
  return 'underdog';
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
  let captainPhone = '';
  let dateRowIdx = -1;
  let timeRowIdx = -1;
  let vsTeamRowIdx = -1;
  let oppPhoneRowIdx = -1;
  let locationRowIdx = -1;
  let headerRowIdx = -1;

  // Scan top header region (first 12 rows max) dynamically by labels
  const maxHeaderScan = Math.min(rows.length, 12);
  for (let r = 0; r < maxHeaderScan; r++) {
    const colA = getCell(rows, r, 0).trim().toLowerCase();
    const colB = getCell(rows, r, 1).trim().toLowerCase();
    const colC = getCell(rows, r, 2).trim().toLowerCase();

    if (colA === 'captain' && !captainName) {
      captainName = getCell(rows, r, 1).trim();
    }
    if ((colA.includes('cell') || colA.includes('phone')) && !captainPhone) {
      captainPhone = getCell(rows, r, 1).trim();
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
    if (
      (colB.includes('opp') || colC.includes('opp')) &&
      (colB.includes('phone') ||
        colB.includes('cpt') ||
        colB.includes('captain') ||
        colC.includes('phone') ||
        colC.includes('cpt') ||
        colC.includes('captain')) &&
      oppPhoneRowIdx === -1
    ) {
      oppPhoneRowIdx = r;
    }
    if (colC.includes('location') && locationRowIdx === -1) {
      locationRowIdx = r;
    }
    if ((colA === 'rank' || colB.includes('waiver') || colB.includes('name')) && headerRowIdx === -1) {
      headerRowIdx = r;
    }
  }

  // Fallbacks matching the canonical Schedule sheet layout
  if (dateRowIdx === -1) dateRowIdx = 1;
  if (timeRowIdx === -1) timeRowIdx = 2;
  if (vsTeamRowIdx === -1) vsTeamRowIdx = 3;
  if (oppPhoneRowIdx === -1) oppPhoneRowIdx = 4;
  if (locationRowIdx === -1) locationRowIdx = 5;
  if (headerRowIdx === -1) headerRowIdx = locationRowIdx;

  // Determine how many match columns exist starting at column index 3 (column D)
  const matchColStart = 3;
  const maxCols = Math.max(
    rows[dateRowIdx]?.length || 0,
    rows[timeRowIdx]?.length || 0,
    rows[vsTeamRowIdx]?.length || 0,
    rows[locationRowIdx]?.length || 0
  );

  const row0ColC = getCell(rows, 0, 2).trim().toLowerCase();
  const row0HasSeedWin =
    row0ColC.includes('win') ||
    row0ColC.includes('seed') ||
    Array.from({ length: Math.max(0, maxCols - matchColStart) }, (_, i) =>
      getCell(rows, 0, matchColStart + i).trim()
    ).some((val) => /\d+(?:\.\d+)?\s*%/.test(val));

  const todayIso = getTodayIsoInTimeZone(timeZone, now);
  const matches: MatchColumn[] = [];
  let runningYear = seasonYear;
  let prevMonth = 0;

  for (let c = matchColStart; c < maxCols; c++) {
    const dateLabel = getCell(rows, dateRowIdx, c).trim();
    const time = getCell(rows, timeRowIdx, c).trim();
    const vsTeam = getCell(rows, vsTeamRowIdx, c).trim();
    const oppCaptainRaw = getCell(rows, oppPhoneRowIdx, c).trim();
    const { name: oppCaptainName, phone: oppCaptainPhone } = parseOppCaptainCell(oppCaptainRaw);
    const location = getCell(rows, locationRowIdx, c).trim();
    const row0Val = row0HasSeedWin ? getCell(rows, 0, c).trim() : '';
    const seedWinLabel = /\d+(?:\.\d+)?\s*%/.test(row0Val) ? row0Val : '';

    // Stop or skip completely empty trailing columns
    if (!dateLabel && !time && !vsTeam && !location && !oppCaptainRaw) {
      continue;
    }

    const dateBg = getCell(backgrounds, dateRowIdx, c).toLowerCase() || '#ffffff';
    const timeBg = getCell(backgrounds, timeRowIdx, c).toLowerCase() || '#ffffff';
    const vsTeamBg = getCell(backgrounds, vsTeamRowIdx, c).toLowerCase() || '#ffffff';
    const oppPhoneBg = getCell(backgrounds, oppPhoneRowIdx, c).toLowerCase() || '#ffffff';
    const locationBg = getCell(backgrounds, locationRowIdx, c).toLowerCase() || '#ffffff';

    const changedFields: string[] = [];
    if (isYellowHighlight(dateBg)) changedFields.push('Date');
    if (isYellowHighlight(timeBg)) changedFields.push('Time');
    if (isYellowHighlight(vsTeamBg)) changedFields.push('Opponent');
    if (isYellowHighlight(oppPhoneBg)) changedFields.push('Opp. Captain Phone');
    if (isYellowHighlight(locationBg)) changedFields.push('Location');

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

    matches.push({
      colIndex: c,
      dateLabel: dateLabel || `Week ${matches.length + 1}`,
      isoDate,
      weekdayLabel,
      time,
      vsTeam,
      oppCaptainName,
      oppCaptainPhone,
      location,
      seedWinLabel,
      powerRankLabel: '',
      winPct: null,
      winPctLabel: '',
      matchupTier: null,
      lineWinPcts: isBye ? [] : parseLineWinPcts(row0Val),
      hasScheduleChange: changedFields.length > 0,
      changedFields,
      cellBackgrounds: {
        date: dateBg,
        time: timeBg,
        vsTeam: vsTeamBg,
        oppCaptainPhone: oppPhoneBg,
        location: locationBg,
      },
      isPast,
      isToday,
      isNext: false,
      isBye,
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

    players.push({
      id: `player-${r}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      rowIndex: r,
      group: currentGroup,
      rank: colA,
      name,
      rawName: colB,
      waiverStatus,
      cells,
    });
  }

  const { entries: waivers, hasWaiversSheet } = parseWaiversSheet(payload.waivers, players);
  const { matchups, hasMatchupsSheet } = parseMatchupsSheet(payload.matchups);

  const matchupEntries = matchups?.entries ?? [];
  for (const match of matches) {
    if (match.isBye) continue;

    const matched = matchupEntries.length > 0 ? findMatchingMatchup(match.vsTeam, matchupEntries) : null;
    if (matched) {
      match.powerRankLabel = matched.powerRankLabel;
      match.winPct = matched.winPct;
      match.winPctLabel = matched.winPctLabel;
      match.matchupTier = matched.tier;
      if (!match.seedWinLabel) {
        match.seedWinLabel = [matched.powerRankLabel, matched.winPctLabel].filter(Boolean).join(' · ');
      }
      continue;
    }

    if (match.seedWinLabel) {
      const pctMatch = match.seedWinLabel.match(/(\d+(?:\.\d+)?)\s*%/);
      if (pctMatch) {
        const pct = Number.parseFloat(pctMatch[1]);
        if (!Number.isNaN(pct)) {
          match.winPct = pct;
          match.winPctLabel = `${Math.round(pct)}%`;
          match.matchupTier = inferTierFromWinPct(pct);
        }
      }
      const rankPart = match.seedWinLabel.split('·')[0]?.trim() ?? '';
      if (rankPart.startsWith('#')) {
        match.powerRankLabel = rankPart;
      }
    }
  }

  return {
    title,
    seasonYear,
    captainName,
    captainPhone,
    matches,
    players,
    waivers,
    hasWaiversSheet,
    matchups,
    hasMatchupsSheet,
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
