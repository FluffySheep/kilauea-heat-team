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
import {
  computeScheduleBallPlan,
  normalizePlayerKey,
  type MatchBallPlan,
} from './ballAssignments';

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
  ballProviderId: string | null;
  ballProviderName: string | null;
  needsBalls: boolean;
}

export interface MatchDayUnbucketedAssignedEntry {
  player: PlayerRow;
  label: string;
  isTentative: boolean;
  balls: PlayerBallBalance | null;
}

export interface MatchDayBallAssignment {
  dateLabel: string;
  label: string;
  lineNumber: 1 | 2 | 3 | null;
  isTentative: boolean;
}

export interface MatchDayBallRow extends PlayerBallBalance {
  scheduledMatches: number;
  matchAssignment: {
    label: string;
    lineNumber: 1 | 2 | 3 | null;
    isTentative: boolean;
  } | null;
  matchAssignments: MatchDayBallAssignment[];
  useBallsDates: string[];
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

export interface MatchDaySingleMatchData {
  match: MatchColumn;
  ballPlan: MatchBallPlan;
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
}

export type MatchDayLayout = 'grid' | 'list' | 'both';

export interface MatchDayExportData extends MatchDaySingleMatchData {
  title: string;
  captainName: string;
  generatedDateLabel: string;
  maxCombinedRating: number;
  hasHalves: boolean;
  hasTentativeSecondHalf: boolean;
  hasHomeOrAway: boolean;
  hasCourts: boolean;
  players: PlayerRow[];
  matches: MatchDaySingleMatchData[];
  gridMatches: MatchDaySingleMatchData[];
  balls: MatchDayBallsSummary;
}

function slugifySegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getUpcomingMatches(
  schedule: ParsedSchedule,
  maxWeeks?: number
): MatchColumn[] {
  const visibleMatches = getVisibleScheduleMatches(schedule.matches, schedule.players);

  const visibleUpcomingNonBye = visibleMatches.filter((m) => !m.isPast && !m.isBye);
  const allUpcomingNonBye = schedule.matches.filter((m) => !m.isPast && !m.isBye);
  const visibleUpcomingAny = visibleMatches.filter((m) => !m.isPast);
  const allUpcomingAny = schedule.matches.filter((m) => !m.isPast);

  const candidates =
    visibleUpcomingNonBye.length > 0
      ? visibleUpcomingNonBye
      : allUpcomingNonBye.length > 0
        ? allUpcomingNonBye
        : visibleUpcomingAny.length > 0
          ? visibleUpcomingAny
          : allUpcomingAny;

  if (maxWeeks !== undefined) {
    return candidates.slice(0, Math.max(1, Math.floor(maxWeeks)));
  }
  return candidates;
}

export function getGridMatchesWithInterveningByes(
  schedule: ParsedSchedule,
  selectedMatches: MatchColumn[]
): MatchColumn[] {
  if (selectedMatches.length <= 1) return selectedMatches;
  const visibleMatches = getVisibleScheduleMatches(schedule.matches, schedule.players);
  const firstCol = Math.min(...selectedMatches.map((m) => m.colIndex));
  const lastCol = Math.max(...selectedMatches.map((m) => m.colIndex));
  const spanned = visibleMatches.filter(
    (m) => m.colIndex >= firstCol && m.colIndex <= lastCol
  );
  return spanned.length > 0 ? spanned : selectedMatches;
}

export function getNextUpcomingMatch(schedule: ParsedSchedule): MatchColumn | null {
  const visibleMatches = getVisibleScheduleMatches(schedule.matches, schedule.players);
  return (
    visibleMatches.find((m) => m.isNext && !m.isBye) ??
    visibleMatches.find((m) => m.isNext) ??
    schedule.matches.find((m) => m.isNext) ??
    getUpcomingMatches(schedule, 1)[0] ??
    null
  );
}

export function buildMatchDayFilename(
  _schedule: ParsedSchedule,
  matchOrMatches: MatchColumn | MatchColumn[],
  layout?: MatchDayLayout
): string {
  const layoutSuffix = layout ? `-${layout}` : '';
  const targetMatches = Array.isArray(matchOrMatches) ? matchOrMatches : [matchOrMatches];
  if (targetMatches.length === 0) {
    return `match-day${layoutSuffix}.png`;
  }
  if (targetMatches.length === 1) {
    const match = targetMatches[0];
    const dateSlug =
      slugifySegment(match.isoDate || match.dateLabel || 'next-match') || 'next-match';
    if (!match.isBye && match.vsTeam.trim()) {
      const oppSlug = slugifySegment(match.vsTeam).slice(0, 28).replace(/-+$/g, '');
      if (oppSlug) {
        return `match-day-${dateSlug}-vs-${oppSlug}${layoutSuffix}.png`;
      }
    }
    return `match-day-${dateSlug}${layoutSuffix}.png`;
  }

  const first = targetMatches[0];
  const last = targetMatches[targetMatches.length - 1];
  const firstSlug = slugifySegment(first.isoDate || first.dateLabel || 'start') || 'start';
  const lastSlug = slugifySegment(last.isoDate || last.dateLabel || 'end') || 'end';
  return `match-day-${firstSlug}-to-${lastSlug}-${targetMatches.length}wks${layoutSuffix}.png`;
}

function buildFallbackBallPlan(match: MatchColumn): MatchBallPlan {
  return {
    colIndex: match.colIndex,
    venueType: match.venueType,
    ballPolicy: match.isBye
      ? 'bye'
      : match.venueType === 'home'
        ? 'home'
        : match.venueType === 'away'
          ? 'away'
          : 'unknown',
    courts: {},
    providersByPlayerId: {},
    providers: [],
    courtsNeedingBalls: [],
  };
}

function buildSingleMatchData(
  schedule: ParsedSchedule,
  match: MatchColumn,
  ballPlan: MatchBallPlan,
  ballsByPlayer: Map<string, PlayerBallBalance>,
  hasBallsData: boolean,
  maxCombinedRating: number
): MatchDaySingleMatchData {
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

    const courtPlan = ballPlan.courts[line.lineKey];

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
      ballProviderId: courtPlan?.providerId ?? null,
      ballProviderName: courtPlan?.providerName ?? null,
      needsBalls: courtPlan?.needsBalls ?? false,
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

  return {
    match,
    ballPlan,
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
  };
}

export function buildMatchDayExportData(
  schedule: ParsedSchedule,
  matchOrMatches: MatchColumn | MatchColumn[],
  generatedDateLabel?: string
): MatchDayExportData {
  const targetMatches = Array.isArray(matchOrMatches) ? matchOrMatches : [matchOrMatches];
  if (targetMatches.length === 0) {
    throw new Error('At least one match is required to build match-day export data.');
  }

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
  const scheduleBallPlan = computeScheduleBallPlan(schedule);
  const allVisibleMatches = getVisibleScheduleMatches(schedule.matches, schedule.players);
  const hasHalves =
    (allVisibleMatches.some((m) => m.half === 'first') &&
      allVisibleMatches.some((m) => m.half === 'second')) ||
    targetMatches.some((m) => m.half === 'first' || m.half === 'second');
  const hasTentativeSecondHalf = allVisibleMatches.some(
    (m) => m.half === 'second' && m.isTentativeMatch
  );
  const hasHomeOrAway = scheduleBallPlan.hasHomeOrAway;

  const matchDataList = targetMatches.map((match) => {
    const ballPlan =
      scheduleBallPlan.byMatchCol[match.colIndex] ?? buildFallbackBallPlan(match);
    return buildSingleMatchData(
      schedule,
      match,
      ballPlan,
      ballsByPlayer,
      hasBallsData,
      maxCombinedRating
    );
  });
  const matchDataByCol = new Map<number, MatchDaySingleMatchData>(
    matchDataList.map((md) => [md.match.colIndex, md])
  );
  const gridMatchColumns = getGridMatchesWithInterveningByes(schedule, targetMatches);
  const gridMatchDataList = gridMatchColumns.map((match) => {
    const existing = matchDataByCol.get(match.colIndex);
    if (existing) return existing;
    const ballPlan =
      scheduleBallPlan.byMatchCol[match.colIndex] ?? buildFallbackBallPlan(match);
    return buildSingleMatchData(
      schedule,
      match,
      ballPlan,
      ballsByPlayer,
      hasBallsData,
      maxCombinedRating
    );
  });
  const hasCourts = gridMatchDataList.some(
    (md) => !md.match.isBye && Boolean(md.match.courts)
  );
  const firstMatchData = matchDataList[0];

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
    const matchAssignments: MatchDayBallAssignment[] = [];
    const useBallsDates: string[] = [];

    for (const md of matchDataList) {
      const m = md.match;
      const cell = matchedPlayer?.cells[m.colIndex];
      if (cell?.status === 'assigned') {
        matchAssignments.push({
          dateLabel: m.dateLabel,
          label: cell.label || 'Playing',
          lineNumber: getAssignedLineNumber(cell.label),
          isTentative: cell.isTentativeLineup,
        });
      }
      if (matchedPlayer && md.ballPlan.providersByPlayerId[matchedPlayer.id]) {
        useBallsDates.push(m.dateLabel);
      }
    }

    const firstCell = matchedPlayer?.cells[targetMatches[0].colIndex];
    const matchAssignment =
      firstCell?.status === 'assigned'
        ? {
            label: firstCell.label || 'Playing',
            lineNumber: getAssignedLineNumber(firstCell.label),
            isTentative: firstCell.isTentativeLineup,
          }
        : null;

    return {
      ...entry,
      scheduledMatches: matchedPlayer?.scheduledMatches ?? 0,
      matchAssignment,
      matchAssignments,
      useBallsDates,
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
    maxCombinedRating,
    hasHalves,
    hasTentativeSecondHalf,
    hasHomeOrAway,
    hasCourts,
    players: schedule.players,
    ...firstMatchData,
    matches: matchDataList,
    gridMatches: gridMatchDataList,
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
