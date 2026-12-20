import { useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
} from 'lucide-react';
import type { AvailabilityCell, MatchColumn, ParsedSchedule, PlayerRow } from '../types/schedule';
import { getMatchAvailabilitySummary } from '../lib/sheetParser';
import { analyzeMatchPairings, inferMaxCombinedRating } from '../lib/mixedDoubles';
import { downloadMatchIcs } from '../lib/icsExport';
import { MixedLinesBadge, MixedLinesPanel } from './MixedLinesPanel';

interface MatchCardsViewProps {
  schedule: ParsedSchedule;
  highlightedPlayerId: string;
}

function isRealLocation(location: string): boolean {
  return Boolean(location && !/^(tbd|n\/a|none|-)$/i.test(location.trim()));
}

function getGoogleMapsHref(location: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${location} Hawaii tennis`)}`;
}

function renderStatusPill(cell: AvailabilityCell | undefined) {
  if (!cell || (cell.status === 'available' && !cell.label)) {
    return (
      <span className="inline-flex items-center rounded-md bg-emerald-50/80 text-emerald-700 px-2 py-0.5 text-[11px] font-semibold">
        Available
      </span>
    );
  }
  if (cell.status === 'unavailable') {
    return (
      <span
        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${
          cell.isScheduleChange
            ? 'bg-[#fef08a] text-amber-950 ring-1 ring-amber-400'
            : 'bg-red-50 text-red-700 border border-red-200/80'
        }`}
      >
        {cell.label}
      </span>
    );
  }
  if (cell.status === 'tentative') {
    return (
      <span className="inline-flex items-center rounded-md bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 text-[11px] font-bold">
        {cell.label}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${
        cell.isScheduleChange
          ? 'bg-[#fef08a] text-amber-950 ring-1 ring-amber-400'
          : 'bg-emerald-600 text-white'
      }`}
    >
      {cell.label}
    </span>
  );
}

export function MatchCardsView({ schedule, highlightedPlayerId }: MatchCardsViewProps) {
  const pastCount = schedule.matches.filter((m) => m.isPast).length;
  const changesCount = schedule.matches.filter((m) => m.hasScheduleChange).length;

  const [showPast, setShowPast] = useState(pastCount === 0);
  const [changesOnly, setChangesOnly] = useState(false);

  const defaultExpandedCol =
    schedule.matches.find((m) => m.isNext)?.colIndex ?? schedule.matches[0]?.colIndex ?? -1;
  const [expandedCols, setExpandedCols] = useState<Record<number, boolean>>({
    [defaultExpandedCol]: true,
  });

  const highlightedPlayer = schedule.players.find((p) => p.id === highlightedPlayerId) || null;
  const women = schedule.players.filter((p) => p.group === 'women');
  const men = schedule.players.filter((p) => p.group === 'men');

  const visibleMatches = schedule.matches.filter((m) => {
    if (!showPast && m.isPast) return false;
    if (changesOnly && !m.hasScheduleChange) return false;
    return true;
  });

  const toggleExpand = (colIndex: number) => {
    setExpandedCols((prev) => ({ ...prev, [colIndex]: !prev[colIndex] }));
  };

  return (
    <div className="space-y-4">
      {/* Filter Controls */}
      {(pastCount > 0 || changesCount > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {pastCount > 0 && (
            <button
              type="button"
              onClick={() => setShowPast((prev) => !prev)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                showPast
                  ? 'bg-stone-800 text-white border-stone-800'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              }`}
            >
              {showPast ? `Showing Past Matches (${pastCount})` : `Show Past Matches (${pastCount})`}
            </button>
          )}
          {changesCount > 0 && (
            <button
              type="button"
              onClick={() => setChangesOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                changesOnly
                  ? 'bg-[#fef08a] text-amber-950 border-amber-400'
                  : 'bg-white text-stone-700 border-stone-200 hover:bg-amber-50/50'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              <span>Schedule Changes ({changesCount})</span>
            </button>
          )}
        </div>
      )}

      {/* Match Cards List */}
      {visibleMatches.length === 0 ? (
        <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center text-sm text-stone-500">
          No matches match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {visibleMatches.map((match) => (
            <MatchCard
              key={match.colIndex}
              schedule={schedule}
              match={match}
              women={women}
              men={men}
              highlightedPlayer={highlightedPlayer}
              isExpanded={Boolean(expandedCols[match.colIndex])}
              onToggle={() => toggleExpand(match.colIndex)}
            />
          ))}
        </div>
      )}

      {/* Legend */}
      {schedule.legend.length > 0 && (
        <div className="rounded-xl bg-white border border-stone-200/80 px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-stone-600">
          <span className="font-bold uppercase tracking-wide text-stone-400">Legend</span>
          {schedule.legend.map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-1.5">
              {item.isYellow && (
                <span className="inline-block h-3 w-3 rounded-sm bg-[#fef08a] border border-amber-400" />
              )}
              <span>{item.text}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

interface MatchCardProps {
  schedule: ParsedSchedule;
  match: MatchColumn;
  women: PlayerRow[];
  men: PlayerRow[];
  highlightedPlayer: PlayerRow | null;
  isExpanded: boolean;
  onToggle: () => void;
}

function MatchCard({
  schedule,
  match,
  women,
  men,
  highlightedPlayer,
  isExpanded,
  onToggle,
}: MatchCardProps) {
  const summary = getMatchAvailabilitySummary(schedule.players, match.colIndex);
  const maxCombined = inferMaxCombinedRating(schedule.title);
  const pairingAnalysis = analyzeMatchPairings(schedule.players, match.colIndex, maxCombined);
  const myCell = highlightedPlayer ? highlightedPlayer.cells[match.colIndex] : undefined;
  const cleanOppPhone = match.oppCaptainPhone.replace(/[^\d+]/g, '');

  return (
    <article
      className={`rounded-2xl border bg-white overflow-hidden transition ${
        match.hasScheduleChange
          ? 'border-amber-300 shadow-sm shadow-amber-100'
          : match.isNext
            ? 'border-[#d94e34]/40 shadow-sm'
            : 'border-stone-200/90'
      } ${match.isPast ? 'opacity-70' : ''}`}
    >
      {match.hasScheduleChange && (
        <div className="bg-[#fef08a]/90 border-b border-amber-300/80 px-4 py-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-950">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" />
          <span>Schedule Change: {match.changedFields.join(', ')}</span>
        </div>
      )}

      <div className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          {/* Date & Match Metadata */}
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-base font-extrabold tabular-nums ${
                  match.changedFields.includes('Date')
                    ? 'bg-[#fef08a] text-amber-950 px-2 py-0.5 rounded-md'
                    : 'text-stone-900'
                }`}
              >
                {match.weekdayLabel ? `${match.weekdayLabel}, ${match.dateLabel}` : match.dateLabel}
              </span>

              {match.isNext && (
                <span className="rounded-full bg-[#d94e34] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  {match.isToday ? 'Today' : 'Next'}
                </span>
              )}

              {match.isBye && (
                <span className="rounded-full bg-stone-100 border border-stone-200 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600">
                  BYE Week
                </span>
              )}

              {!match.isBye && (
                <span
                  className={`text-sm font-bold ${
                    match.changedFields.includes('Opponent')
                      ? 'bg-[#fef08a] text-amber-950 px-2 py-0.5 rounded-md'
                      : match.vsTeam
                        ? 'text-stone-800'
                        : 'text-stone-400 font-medium'
                  }`}
                >
                  {match.vsTeam ? `vs ${match.vsTeam}` : 'Opponent TBD'}
                </span>
              )}
            </div>

            {!match.isBye && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-stone-600">
                <span
                  className={`inline-flex items-center gap-1.5 tabular-nums ${
                    match.changedFields.includes('Time')
                      ? 'bg-[#fef08a] text-amber-950 font-semibold px-2 py-0.5 rounded-md'
                      : ''
                  }`}
                >
                  <Clock className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  <span>{match.time || 'Time TBD'}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 ${
                    match.changedFields.includes('Location')
                      ? 'bg-[#fef08a] text-amber-950 font-semibold px-2 py-0.5 rounded-md'
                      : ''
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  {isRealLocation(match.location) ? (
                    <a
                      href={getGoogleMapsHref(match.location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[#c84b31] underline decoration-stone-300 underline-offset-2"
                    >
                      <span>{match.location}</span>
                      <ExternalLink className="h-3 w-3 text-stone-400" />
                    </a>
                  ) : (
                    <span>{match.location || 'Location TBD'}</span>
                  )}
                </span>

                {match.oppCaptainPhone && (
                  <a
                    href={`tel:${cleanOppPhone}`}
                    className={`inline-flex items-center gap-1.5 hover:text-[#c84b31] tabular-nums ${
                      match.changedFields.includes('Opp. Captain Phone')
                        ? 'bg-[#fef08a] text-amber-950 font-semibold px-2 py-0.5 rounded-md'
                        : ''
                    }`}
                  >
                    <Phone className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                    <span>Opp. Cpt: {match.oppCaptainPhone}</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Right Summary & Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {highlightedPlayer && (
              <div className="flex items-center gap-1.5 rounded-lg bg-stone-50 border border-stone-200 px-2.5 py-1 text-xs">
                <span className="text-stone-500 font-medium">{highlightedPlayer.name.split(' ')[0]}:</span>
                {renderStatusPill(myCell)}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
              <span className="rounded-md bg-rose-50 text-rose-800 px-2 py-1 font-semibold">
                W {summary.womenAvailable}/{summary.womenTotal}
              </span>
              <span className="rounded-md bg-sky-50 text-sky-800 px-2 py-1 font-semibold">
                M {summary.menAvailable}/{summary.menTotal}
              </span>
              {!match.isBye && <MixedLinesBadge analysis={pairingAnalysis} />}
            </div>

            {match.isoDate && !match.isBye && (
              <button
                type="button"
                onClick={() => downloadMatchIcs(schedule, match)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition cursor-pointer"
                title="Add to Calendar (.ics)"
              >
                <CalendarPlus className="h-3.5 w-3.5 text-stone-500" />
                <span className="hidden sm:inline">.ics</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggle}
              aria-expanded={isExpanded}
              className="inline-flex items-center gap-1 rounded-lg bg-stone-100 hover:bg-stone-200/80 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition cursor-pointer"
            >
              <span>Roster</span>
              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Expandable 3-Line Mixed Doubles + Roster Availability Breakdown */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-stone-100 space-y-4">
            {!match.isBye && <MixedLinesPanel analysis={pairingAnalysis} />}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <GroupAvailabilityList
                title="Women"
                accentClass="bg-rose-50/70 border-rose-200/70 text-rose-900"
                players={women}
                colIndex={match.colIndex}
                highlightedPlayerId={highlightedPlayer?.id || ''}
              />
              <GroupAvailabilityList
                title="Men"
                accentClass="bg-sky-50/70 border-sky-200/70 text-sky-900"
                players={men}
                colIndex={match.colIndex}
                highlightedPlayerId={highlightedPlayer?.id || ''}
              />
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

interface GroupAvailabilityListProps {
  title: string;
  accentClass: string;
  players: PlayerRow[];
  colIndex: number;
  highlightedPlayerId: string;
}

function GroupAvailabilityList({
  title,
  accentClass,
  players,
  colIndex,
  highlightedPlayerId,
}: GroupAvailabilityListProps) {
  return (
    <div className="rounded-xl border border-stone-200/80 overflow-hidden">
      <div className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wide border-b ${accentClass}`}>
        {title} ({players.length})
      </div>
      <ul className="divide-y divide-stone-100">
        {players.map((player) => {
          const cell = player.cells[colIndex];
          const isHighlighted = player.id === highlightedPlayerId;
          return (
            <li
              key={player.id}
              className={`px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                isHighlighted ? 'bg-[#fff7f4] ring-1 ring-inset ring-[#d94e34]/30' : 'bg-white'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 text-center rounded bg-stone-100 text-stone-600 font-semibold py-0.5 tabular-nums shrink-0">
                  {player.rank || '—'}
                </span>
                <span className="truncate font-medium text-stone-800">{player.name}</span>
              </div>
              <div className="shrink-0">{renderStatusPill(cell)}</div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
