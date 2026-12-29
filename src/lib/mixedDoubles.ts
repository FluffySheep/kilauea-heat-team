import type { PlayerRow } from '../types/schedule';
import { stripConfirmationMarkers, stripWarningMarkers } from './sheetParser';

export const DEFAULT_MAX_COMBINED_NTRP = 7.0;
export const REQUIRED_MIXED_LINES = 3;
const EPSILON = 1e-9;

export interface MixedPair {
  woman: PlayerRow;
  man: PlayerRow;
  womanRating: number;
  manRating: number;
  combinedRating: number;
}

export interface AssignedLineAnalysis {
  lineKey: string;
  lineLabel: string;
  women: PlayerRow[];
  men: PlayerRow[];
  combinedRating: number | null;
  isMixedPair: boolean;
  isRatingValid: boolean;
  isValid: boolean;
  issue: string | null;
}

export interface MatchPairingAnalysis {
  maxCombined: number;
  requiredLines: number;
  availableWomen: PlayerRow[];
  availableMen: PlayerRow[];
  assignedLines: AssignedLineAnalysis[];
  hasAssignedLineup: boolean;
  assignedValidCount: number;
  assignedHasErrors: boolean;
  optimalPairs: MixedPair[];
  maxLegalLines: number;
  canFieldFullMatch: boolean;
  shortfallReason: string | null;
}

export function inferMaxCombinedRating(title: string): number {
  const match = (title || '').match(/\b([5-9]\.[05]|10\.0)\b/);
  if (match) {
    const parsed = Number(match[1]);
    if (!Number.isNaN(parsed) && parsed >= 5.0 && parsed <= 10.0) {
      return parsed;
    }
  }
  return DEFAULT_MAX_COMBINED_NTRP;
}

export function parseNtrpRating(rank: string): number | null {
  const match = (rank || '').trim().match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const value = Number(match[1]);
  if (Number.isNaN(value) || value <= 0 || value > 7.0) return null;
  return value;
}

export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

/**
 * Finds the maximum number of simultaneous legal mixed pairs (1W + 1M, sum <= maxCombined).
 */
export function findOptimalMixedPairings(
  women: PlayerRow[],
  men: PlayerRow[],
  maxCombined: number = DEFAULT_MAX_COMBINED_NTRP
): MixedPair[] {
  const ratedWomen = women
    .map((player) => ({ player, rating: parseNtrpRating(player.rank) ?? maxCombined }))
    .sort((a, b) => b.rating - a.rating || a.player.name.localeCompare(b.player.name));

  const ratedMen = men
    .map((player) => ({ player, rating: parseNtrpRating(player.rank) ?? maxCombined }))
    .sort((a, b) => b.rating - a.rating || a.player.name.localeCompare(b.player.name));

  const usedMen = new Set<number>();
  const pairs: MixedPair[] = [];

  for (const w of ratedWomen) {
    let bestManIdx = -1;
    for (let i = 0; i < ratedMen.length; i++) {
      if (usedMen.has(i)) continue;
      if (w.rating + ratedMen[i].rating <= maxCombined + EPSILON) {
        bestManIdx = i;
        break;
      }
    }

    if (bestManIdx !== -1) {
      usedMen.add(bestManIdx);
      const m = ratedMen[bestManIdx];
      pairs.push({
        woman: w.player,
        man: m.player,
        womanRating: w.rating,
        manRating: m.rating,
        combinedRating: Number((w.rating + m.rating).toFixed(1)),
      });
    }
  }

  return pairs.sort(
    (a, b) =>
      b.combinedRating - a.combinedRating ||
      b.manRating - a.manRating ||
      a.woman.name.localeCompare(b.woman.name)
  );
}

function normalizeLineLabel(raw: string): { key: string; label: string; sortOrder: number } | null {
  const trimmed = stripWarningMarkers(stripConfirmationMarkers(raw));
  if (!trimmed) return null;

  const numbered = trimmed.match(/^(?:line|court|match|mix|mixed|c|d|l|#)?\s*([1-9])\s*\??$/i);
  if (numbered) {
    const num = Number(numbered[1]);
    return { key: `line-${num}`, label: `Line ${num}`, sortOrder: num };
  }
  return null;
}

export function analyzeAssignedLineups(
  players: PlayerRow[],
  colIndex: number,
  maxCombined: number = DEFAULT_MAX_COMBINED_NTRP
): AssignedLineAnalysis[] {
  const buckets = new Map<
    string,
    { label: string; sortOrder: number; women: PlayerRow[]; men: PlayerRow[] }
  >();

  for (const player of players) {
    const cell = player.cells[colIndex];
    if (!cell || cell.status !== 'assigned') continue;

    const normalized = normalizeLineLabel(cell.rawValue);
    if (!normalized) continue;

    if (!buckets.has(normalized.key)) {
      buckets.set(normalized.key, {
        label: normalized.label,
        sortOrder: normalized.sortOrder,
        women: [],
        men: [],
      });
    }
    const bucket = buckets.get(normalized.key)!;
    if (player.group === 'women') {
      bucket.women.push(player);
    } else if (player.group === 'men') {
      bucket.men.push(player);
    }
  }

  return Array.from(buckets.entries())
    .sort((a, b) => a[1].sortOrder - b[1].sortOrder)
    .map(([lineKey, bucket]) => {
      const isMixedPair = bucket.women.length === 1 && bucket.men.length === 1;
      let combinedRating: number | null = null;
      let isRatingValid = false;
      let issue: string | null = null;

      if (isMixedPair) {
        const wRating = parseNtrpRating(bucket.women[0].rank);
        const mRating = parseNtrpRating(bucket.men[0].rank);
        if (wRating !== null && mRating !== null) {
          combinedRating = Number((wRating + mRating).toFixed(1));
          isRatingValid = combinedRating <= maxCombined + EPSILON;
          if (!isRatingValid) {
            issue = `Combined ${formatRating(combinedRating)} exceeds ${formatRating(maxCombined)} limit`;
          }
        } else {
          isRatingValid = true;
        }
      } else if (bucket.women.length === 1 && bucket.men.length === 0) {
        issue = 'Needs a male partner';
      } else if (bucket.men.length === 1 && bucket.women.length === 0) {
        issue = 'Needs a female partner';
      } else {
        issue = `Must pair 1 woman + 1 man (${bucket.women.length}W / ${bucket.men.length}M)`;
      }

      return {
        lineKey,
        lineLabel: bucket.label,
        women: bucket.women,
        men: bucket.men,
        combinedRating,
        isMixedPair,
        isRatingValid,
        isValid: isMixedPair && isRatingValid,
        issue,
      };
    });
}

export function analyzeMatchPairings(
  players: PlayerRow[],
  colIndex: number,
  maxCombined: number = DEFAULT_MAX_COMBINED_NTRP,
  requiredLines: number = REQUIRED_MIXED_LINES
): MatchPairingAnalysis {
  const availableWomen = players.filter((p) => {
    if (p.group !== 'women') return false;
    const cell = p.cells[colIndex];
    return !cell || cell.status === 'available' || cell.status === 'assigned';
  });

  const availableMen = players.filter((p) => {
    if (p.group !== 'men') return false;
    const cell = p.cells[colIndex];
    return !cell || cell.status === 'available' || cell.status === 'assigned';
  });

  const optimalPairs = findOptimalMixedPairings(availableWomen, availableMen, maxCombined);
  const maxLegalLines = optimalPairs.length;
  const canFieldFullMatch = maxLegalLines >= requiredLines;

  let shortfallReason: string | null = null;
  if (!canFieldFullMatch) {
    if (availableWomen.length < requiredLines && availableMen.length < requiredLines) {
      shortfallReason = `Only ${availableWomen.length}W and ${availableMen.length}M available (need ${requiredLines} each)`;
    } else if (availableWomen.length < requiredLines) {
      shortfallReason = `Only ${availableWomen.length} women available (need ${requiredLines})`;
    } else if (availableMen.length < requiredLines) {
      shortfallReason = `Only ${availableMen.length} men available (need ${requiredLines})`;
    } else {
      shortfallReason = `Only ${maxLegalLines} of ${requiredLines} legal ≤ ${formatRating(maxCombined)} pairs available`;
    }
  }

  const assignedLines = analyzeAssignedLineups(players, colIndex, maxCombined);
  const hasAssignedLineup = assignedLines.length > 0;
  const assignedValidCount = assignedLines.filter((l) => l.isValid).length;
  const assignedHasErrors = assignedLines.some((l) => !l.isValid);

  return {
    maxCombined,
    requiredLines,
    availableWomen,
    availableMen,
    assignedLines,
    hasAssignedLineup,
    assignedValidCount,
    assignedHasErrors,
    optimalPairs,
    maxLegalLines,
    canFieldFullMatch,
    shortfallReason,
  };
}
