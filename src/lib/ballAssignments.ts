import type {
  MatchVenueType,
  ParsedSchedule,
  PlayerBallBalance,
} from '../types/schedule';
import { getVisibleScheduleMatches } from './sheetParser';
import {
  analyzeAssignedLineups,
  inferMaxCombinedRating,
} from './mixedDoubles';

export interface CourtBallAssignment {
  lineKey: string;
  lineLabel: string;
  providerId: string | null;
  providerName: string | null;
  ballsBefore: number;
  ballsAfter: number;
  needsBalls: boolean;
}

export interface PlayerBallUseAssignment {
  lineKey: string;
  lineLabel: string;
  ballsBefore: number;
  ballsAfter: number;
}

export interface MatchBallPlan {
  colIndex: number;
  venueType: MatchVenueType;
  ballPolicy: 'home' | 'away' | 'bye' | 'unknown';
  courts: Record<string, CourtBallAssignment>;
  providersByPlayerId: Record<string, PlayerBallUseAssignment>;
  providers: {
    lineKey: string;
    lineLabel: string;
    playerId: string;
    playerName: string;
  }[];
  courtsNeedingBalls: string[];
}

export interface ScheduleBallPlan {
  hasBallsData: boolean;
  hasHomeOrAway: boolean;
  byMatchCol: Record<number, MatchBallPlan>;
}

export function normalizePlayerKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName.trim();
}

export function computeScheduleBallPlan(schedule: ParsedSchedule): ScheduleBallPlan {
  const hasBallsData = schedule.balls.players.length > 0;
  const projected = new Map<string, number>();
  const currentByKey = new Map<string, PlayerBallBalance>();

  for (const entry of schedule.balls.players) {
    const key = normalizePlayerKey(entry.name);
    projected.set(key, Math.max(0, entry.onHand));
    currentByKey.set(key, entry);
  }

  const visibleMatches = getVisibleScheduleMatches(schedule.matches, schedule.players);
  const maxCombined = inferMaxCombinedRating(schedule.title);
  const byMatchCol: Record<number, MatchBallPlan> = {};
  let hasHomeOrAway = false;

  for (const match of visibleMatches) {
    if (!match.isBye && (match.venueType === 'home' || match.venueType === 'away')) {
      hasHomeOrAway = true;
    }

    if (match.isBye) {
      byMatchCol[match.colIndex] = {
        colIndex: match.colIndex,
        venueType: match.venueType,
        ballPolicy: 'bye',
        courts: {},
        providersByPlayerId: {},
        providers: [],
        courtsNeedingBalls: [],
      };
      continue;
    }

    if (match.venueType === 'away') {
      byMatchCol[match.colIndex] = {
        colIndex: match.colIndex,
        venueType: 'away',
        ballPolicy: 'away',
        courts: {},
        providersByPlayerId: {},
        providers: [],
        courtsNeedingBalls: [],
      };
      continue;
    }

    if (match.venueType !== 'home') {
      byMatchCol[match.colIndex] = {
        colIndex: match.colIndex,
        venueType: match.venueType,
        ballPolicy: 'unknown',
        courts: {},
        providersByPlayerId: {},
        providers: [],
        courtsNeedingBalls: [],
      };
      continue;
    }

    const courts: Record<string, CourtBallAssignment> = {};
    const providersByPlayerId: Record<string, PlayerBallUseAssignment> = {};
    const providers: {
      lineKey: string;
      lineLabel: string;
      playerId: string;
      playerName: string;
    }[] = [];
    const courtsNeedingBalls: string[] = [];

    if (hasBallsData && !match.isPast) {
      const lines = analyzeAssignedLineups(schedule.players, match.colIndex, maxCombined);
      for (const line of lines) {
        const candidates = [...line.women, ...line.men].filter(
          (p) => (projected.get(normalizePlayerKey(p.name)) ?? 0) > 0
        );

        candidates.sort((a, b) => {
          const ka = normalizePlayerKey(a.name);
          const kb = normalizePlayerKey(b.name);
          const projDiff = (projected.get(kb) ?? 0) - (projected.get(ka) ?? 0);
          if (projDiff !== 0) return projDiff;
          const onHandDiff =
            (currentByKey.get(kb)?.onHand ?? 0) - (currentByKey.get(ka)?.onHand ?? 0);
          if (onHandDiff !== 0) return onHandDiff;
          const distDiff =
            (currentByKey.get(kb)?.distributed ?? 0) -
            (currentByKey.get(ka)?.distributed ?? 0);
          if (distDiff !== 0) return distDiff;
          return a.name.localeCompare(b.name);
        });

        const chosen = candidates[0] ?? null;
        if (chosen) {
          const key = normalizePlayerKey(chosen.name);
          const ballsBefore = projected.get(key) ?? 0;
          const ballsAfter = ballsBefore - 1;
          projected.set(key, ballsAfter);

          courts[line.lineKey] = {
            lineKey: line.lineKey,
            lineLabel: line.lineLabel,
            providerId: chosen.id,
            providerName: chosen.name,
            ballsBefore,
            ballsAfter,
            needsBalls: false,
          };
          providersByPlayerId[chosen.id] = {
            lineKey: line.lineKey,
            lineLabel: line.lineLabel,
            ballsBefore,
            ballsAfter,
          };
          providers.push({
            lineKey: line.lineKey,
            lineLabel: line.lineLabel,
            playerId: chosen.id,
            playerName: chosen.name,
          });
        } else {
          courts[line.lineKey] = {
            lineKey: line.lineKey,
            lineLabel: line.lineLabel,
            providerId: null,
            providerName: null,
            ballsBefore: 0,
            ballsAfter: 0,
            needsBalls: true,
          };
          courtsNeedingBalls.push(line.lineLabel);
        }
      }
    }

    byMatchCol[match.colIndex] = {
      colIndex: match.colIndex,
      venueType: 'home',
      ballPolicy: 'home',
      courts,
      providersByPlayerId,
      providers,
      courtsNeedingBalls,
    };
  }

  return {
    hasBallsData,
    hasHomeOrAway,
    byMatchCol,
  };
}
