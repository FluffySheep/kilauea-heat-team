import type {
  BallLogEntry,
  MatchColumn,
  ParsedSchedule,
  PlayerBallBalance,
  PlayerGroup,
  PlayerRow,
} from '../types/schedule';
import {
  getAssignedLineNumber,
  getMatchAvailabilitySummary,
  getVisibleScheduleMatches,
} from './sheetParser';
import {
  analyzeMatchPairings,
  inferMaxCombinedRating,
} from './mixedDoubles';

export interface MatchDayPlayerWithBalls {
  player: PlayerRow;
  balls: PlayerBallBalance | null;
}

export interface MatchDayLineEntry {
  lineKey: string;
  lineLabel: string;
  lineNumber: 1 | 2 | 3 | null;
  isTentative: boolean;
  displayLabel: string;
  women: MatchDayPlayerWithBalls[];
  men: MatchDayPlayerWithBalls[];
  combinedRating: number | null;
  isValid: boolean;
  issue: string | null;
  courtBallsOnHand: number | null;
}

export interface MatchDayUnbucketedAssignedEntry {
  player: PlayerRow;
  label: string;
  isTentative: boolean;
  balls: PlayerBallBalance | null;
}

export interface MatchDayBallRow extends PlayerBallBalance {
  matchAssignment: {
    label: string;
    lineNumber: 1 | 2 | 3 | null;
    isTentative: boolean;
  } | null;
}

export interface MatchDayBallSection {
  group: PlayerGroup;
  label: string;
  rows: MatchDayBallRow[];
}

export interface MatchDayBallsSummary {
  hasBallsSheet: boolean;
  hasBallsData: boolean;
  targetPerPlayer: number;
  startingStock: number | null;
  reserveLeft: number | null;
  totalPlayers: number;
  holdingCount: number;
  needsRefillCount: number;
  totalDistributed: number;
  totalUsed: number;
  totalOnHand: number;
  sections: MatchDayBallSection[];
  recentLog: BallLogEntry[];
  totalLogCount: number;
}

export interface MatchDayExportData {
  title: string;
  captainName: string;
  generatedDateLabel: string;
  match: MatchColumn;
  maxCombinedRating: number;
  availabilitySummary: {
    womenAvailable: number;
    womenTotal: number;
    menAvailable: number;
    menTotal: number;
    totalUnavailable: number;
    assignedCount: number;
  };
  hasAssignedLineup: boolean;
  assignedValidCount: number;
  assignedHasErrors: boolean;
  requiredLines: number;
  maxLegalLines: number;
  shortfallReason: string | null;
  lines: MatchDayLineEntry[];
  unbucketedAssigned: MatchDayUnbucketedAssignedEntry[];
  availableWomen: MatchDayPlayerWithBalls[];
  availableMen: MatchDayPlayerWithBalls[];
  availableOther: MatchDayPlayerWithBalls[];
  questionablePlayers: MatchDayPlayerWithBalls[];
  unavailablePlayers: MatchDayPlayerWithBalls[];
  balls: MatchDayBallsSummary;
}

function normalizePlayerKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function slugifySegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getNextUpcomingMatch(schedule: ParsedSchedule): MatchColumn | null {
  const visibleMatches = getVisibleScheduleMatches(schedule.matches, schedule.players);
  return (
    visibleMatches.find((m) => m.isNext && !m.isBye) ??
    visibleMatches.find((m) => m.isNext) ??
    schedule.matches.find((m) => m.isNext) ??
    visibleMatches.find((m) => !m.isPast && !m.isBye) ??
    visibleMatches.find((m) => !m.isPast) ??
    null
  );
}

export function buildMatchDayFilename(
  _schedule: ParsedSchedule,
  match: MatchColumn
): string {
  const dateSlug = slugifySegment(match.isoDate || match.dateLabel || 'next-match') || 'next-match';
  if (!match.isBye && match.vsTeam.trim()) {
    const oppSlug = slugifySegment(match.vsTeam).slice(0, 28).replace(/-+$/g, '');
    if (oppSlug) {
      return `match-day-${dateSlug}-vs-${oppSlug}.png`;
    }
  }
  return `match-day-${dateSlug}.png`;
}

export function buildMatchDayExportData(
  schedule: ParsedSchedule,
  match: MatchColumn,
  generatedDateLabel?: string
): MatchDayExportData {
  const resolvedDateLabel =
    generatedDateLabel ??
    new Intl.DateTimeFormat('en-US', {
      timeZone: schedule.timeZone,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date());

  const ballsByPlayer = new Map<string, PlayerBallBalance>();
  for (const entry of schedule.balls.players) {
    ballsByPlayer.set(normalizePlayerKey(entry.name), entry);
  }

  const scheduleByPlayer = new Map<string, PlayerRow>();
  for (const player of schedule.players) {
    scheduleByPlayer.set(normalizePlayerKey(player.name), player);
  }

  const hasBallsData = schedule.balls.players.length > 0;
  const maxCombinedRating = inferMaxCombinedRating(schedule.title);
  const availabilitySummary = getMatchAvailabilitySummary(schedule.players, match.colIndex);
  const analysis = analyzeMatchPairings(schedule.players, match.colIndex, maxCombinedRating);

  const linePlayerIds = new Set<string>();
  const lines: MatchDayLineEntry[] = analysis.assignedLines.map((line) => {
    const women: MatchDayPlayerWithBalls[] = line.women.map((player) => {
      linePlayerIds.add(player.id);
      return {
        player,
        balls: ballsByPlayer.get(normalizePlayerKey(player.name)) ?? null,
      };
    });
    const men: MatchDayPlayerWithBalls[] = line.men.map((player) => {
      linePlayerIds.add(player.id);
      return {
        player,
        balls: ballsByPlayer.get(normalizePlayerKey(player.name)) ?? null,
      };
    });

    const isTentative = [...line.women, ...line.men].some((player) =>
      Boolean(player.cells[match.colIndex]?.isTentativeLineup)
    );
    const allMembers = [...women, ...men];
    const courtBallsOnHand = hasBallsData
      ? allMembers.reduce((sum, member) => sum + (member.balls?.onHand ?? 0), 0)
      : null;

    return {
      lineKey: line.lineKey,
      lineLabel: line.lineLabel,
      lineNumber: getAssignedLineNumber(line.lineLabel),
      isTentative,
      displayLabel: isTentative ? `${line.lineLabel}?` : line.lineLabel,
      women,
      men,
      combinedRating: line.combinedRating,
      isValid: line.isValid,
      issue: line.issue,
      courtBallsOnHand,
    };
  });

  const unbucketedAssigned: MatchDayUnbucketedAssignedEntry[] = [];
  const availableWomen: MatchDayPlayerWithBalls[] = [];
  const availableMen: MatchDayPlayerWithBalls[] = [];
  const availableOther: MatchDayPlayerWithBalls[] = [];
  const questionablePlayers: MatchDayPlayerWithBalls[] = [];
  const unavailablePlayers: MatchDayPlayerWithBalls[] = [];

  for (const player of schedule.players) {
    const cell = player.cells[match.colIndex];
    const balls = ballsByPlayer.get(normalizePlayerKey(player.name)) ?? null;

    if (cell?.status === 'assigned') {
      if (!linePlayerIds.has(player.id)) {
        unbucketedAssigned.push({
          player,
          label: cell.label || 'Playing',
          isTentative: cell.isTentativeLineup,
          balls,
        });
      }
      continue;
    }

    if (cell?.status === 'tentative') {
      questionablePlayers.push({ player, balls });
      continue;
    }

    if (cell?.status === 'unavailable') {
      unavailablePlayers.push({ player, balls });
      continue;
    }

    if (player.group === 'women') {
      availableWomen.push({ player, balls });
    } else if (player.group === 'men') {
      availableMen.push({ player, balls });
    } else {
      availableOther.push({ player, balls });
    }
  }

  const totalPlayers = schedule.balls.players.length;
  const totalDistributed = schedule.balls.players.reduce((sum, p) => sum + p.distributed, 0);
  const totalUsed = schedule.balls.players.reduce((sum, p) => sum + p.used, 0);
  const totalOnHand = schedule.balls.players.reduce((sum, p) => sum + p.onHand, 0);
  const holdingCount = schedule.balls.players.filter((p) => p.onHand > 0).length;
  const needsRefillCount = schedule.balls.players.filter(
    (p) => p.status === 'low' || p.status === 'out'
  ).length;
  const reserveLeft =
    schedule.balls.startingStock !== null
      ? schedule.balls.startingStock - totalDistributed
      : null;

  const toBallRow = (entry: PlayerBallBalance): MatchDayBallRow => {
    const matchedPlayer = scheduleByPlayer.get(normalizePlayerKey(entry.name));
    const cell = matchedPlayer?.cells[match.colIndex];
    const matchAssignment =
      cell?.status === 'assigned'
        ? {
            label: cell.label || 'Playing',
            lineNumber: getAssignedLineNumber(cell.label),
            isTentative: cell.isTentativeLineup,
          }
        : null;
    return {
      ...entry,
      matchAssignment,
    };
  };

  const ballWomen = schedule.balls.players.filter((p) => p.group === 'women').map(toBallRow);
  const ballMen = schedule.balls.players.filter((p) => p.group === 'men').map(toBallRow);
  const ballOther = schedule.balls.players.filter((p) => p.group === 'other').map(toBallRow);

  const sections: MatchDayBallSection[] = [];
  if (ballWomen.length > 0) {
    sections.push({
      group: 'women',
      label: `Women (${ballWomen.length})`,
      rows: ballWomen,
    });
  }
  if (ballMen.length > 0) {
    sections.push({
      group: 'men',
      label: `Men (${ballMen.length})`,
      rows: ballMen,
    });
  }
  if (ballOther.length > 0) {
    sections.push({
      group: 'other',
      label: `Roster (${ballOther.length})`,
      rows: ballOther,
    });
  }

  const recentLog = [...schedule.balls.log].reverse().slice(0, 5);

  return {
    title: schedule.title,
    captainName: schedule.captainName,
    generatedDateLabel: resolvedDateLabel,
    match,
    maxCombinedRating,
    availabilitySummary,
    hasAssignedLineup: analysis.hasAssignedLineup,
    assignedValidCount: analysis.assignedValidCount,
    assignedHasErrors: analysis.assignedHasErrors,
    requiredLines: analysis.requiredLines,
    maxLegalLines: analysis.maxLegalLines,
    shortfallReason: analysis.shortfallReason,
    lines,
    unbucketedAssigned,
    availableWomen,
    availableMen,
    availableOther,
    questionablePlayers,
    unavailablePlayers,
    balls: {
      hasBallsSheet: schedule.hasBallsSheet,
      hasBallsData,
      targetPerPlayer: schedule.balls.targetPerPlayer,
      startingStock: schedule.balls.startingStock,
      reserveLeft,
      totalPlayers,
      holdingCount,
      needsRefillCount,
      totalDistributed,
      totalUsed,
      totalOnHand,
      sections,
      recentLog,
      totalLogCount: schedule.balls.log.length,
    },
  };
}
