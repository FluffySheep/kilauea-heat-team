import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ParsedSchedule, PlayerRow } from '../types/schedule';
import {
  getAssignedLineNumber,
  getMatchAvailabilitySummary,
  getVisibleScheduleMatches,
} from '../lib/sheetParser';
import {
  analyzeMatchPairings,
  formatRating,
  inferMaxCombinedRating,
} from '../lib/mixedDoubles';

interface MatchListProps {
  schedule: ParsedSchedule;
}

function getAssignedCourtRowClasses(lineLabel: string): string {
  switch (getAssignedLineNumber(lineLabel)) {
    case 1:
      return 'bg-emerald-50 text-emerald-950';
    case 2:
      return 'bg-blue-50 text-blue-950';
    case 3:
      return 'bg-violet-50 text-violet-950';
    default:
      return 'bg-stone-50';
  }
}

function getAssignedTextClass(label: string): string {
  switch (getAssignedLineNumber(label)) {
    case 1:
      return 'text-emerald-700';
    case 2:
      return 'text-blue-700';
    case 3:
      return 'text-violet-700';
    default:
      return 'text-emerald-700';
  }
}

export function MatchList({ schedule }: MatchListProps) {
  const matches = getVisibleScheduleMatches(schedule.matches, schedule.players);
  const defaultExpanded =
    matches.find((m) => m.isNext)?.colIndex ?? matches[0]?.colIndex ?? -1;
  const [expanded, setExpanded] = useState<Record<number, boolean>>({ [defaultExpanded]: true });

  const women = schedule.players.filter((p) => p.group === 'women');
  const men = schedule.players.filter((p) => p.group === 'men');
  const maxCombined = inferMaxCombinedRating(schedule.title);
  const limitLabel = formatRating(maxCombined);

  const toggle = (colIndex: number) =>
    setExpanded((prev) => ({ ...prev, [colIndex]: !prev[colIndex] }));

  return (
    <div className="space-y-3">
      {matches.map((match) => {
        const summary = getMatchAvailabilitySummary(schedule.players, match.colIndex);
        const analysis = analyzeMatchPairings(schedule.players, match.colIndex, maxCombined);
        const isOpen = Boolean(expanded[match.colIndex]);
        const hasLineIssue = analysis.hasAssignedLineup
          ? analysis.assignedHasErrors
          : !analysis.canFieldFullMatch;

        return (
          <article
            key={match.colIndex}
            className={`rounded-xl border overflow-hidden ${
              match.hasScheduleChange
                ? 'border-amber-300 bg-white'
                : match.isNext
                  ? 'border-[#d94e34]/50 bg-white'
                  : match.isTentativeMatch
                    ? 'border-gray-300 bg-gray-100/90'
                    : 'border-stone-200 bg-white'
            }`}
          >
            <div className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-bold text-sm tabular-nums ${
                        match.changedFields.includes('Date')
                          ? 'bg-[#fef08a] px-1.5 py-0.5 rounded'
                          : 'text-stone-900'
                      }`}
                    >
                      {match.weekdayLabel ? `${match.weekdayLabel}, ${match.dateLabel}` : match.dateLabel}
                    </span>
                    {match.isNext && (
                      <span className="rounded bg-[#d94e34] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                        Next
                      </span>
                    )}
                    {match.half === 'first' && (
                      <span className="rounded bg-emerald-50 text-emerald-800 px-1.5 py-0.5 text-[10px] font-semibold">
                        1st Half
                      </span>
                    )}
                    {match.half === 'second' && (
                      <span
                        className={
                          match.isTentativeMatch
                            ? 'rounded bg-gray-200 border border-gray-300 text-gray-800 px-1.5 py-0.5 text-[10px] font-semibold'
                            : 'rounded bg-amber-50 border border-amber-200 text-amber-900 px-1.5 py-0.5 text-[10px] font-semibold'
                        }
                      >
                        {match.isTentativeMatch ? '2nd Half · Tentative' : '2nd Half'}
                      </span>
                    )}
                    {match.hasScheduleChange && (
                      <span className="rounded bg-[#fef08a] px-1.5 py-0.5 text-[10px] font-bold text-amber-950">
                        Schedule Change
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-stone-800">
                    {match.isBye ? (
                      <span className="text-stone-400">BYE</span>
                    ) : match.vsTeam ? (
                      <span
                        className={
                          match.changedFields.includes('Opponent')
                            ? 'bg-[#fef08a] px-1 rounded'
                            : ''
                        }
                      >
                        vs {match.vsTeam}
                      </span>
                    ) : (
                      <span className="text-stone-400 font-normal">Opponent TBD</span>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggle(match.colIndex)}
                  aria-expanded={isOpen}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-50 shrink-0 cursor-pointer"
                >
                  <span>Roster</span>
                  {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>

              {!match.isBye && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 tabular-nums">
                  <span
                    className={
                      match.changedFields.includes('Time')
                        ? 'bg-[#fef08a] text-amber-950 font-semibold px-1.5 py-0.5 rounded'
                        : ''
                    }
                  >
                    {match.time || 'Time TBD'}
                  </span>
                  <span className="text-stone-300">·</span>
                  <span
                    className={
                      match.changedFields.includes('Location')
                        ? 'bg-[#fef08a] text-amber-950 font-semibold px-1.5 py-0.5 rounded'
                        : ''
                    }
                  >
                    {match.location || 'Location TBD'}
                  </span>
                </div>
              )}

              {/* Compact availability + 3-line <= 7.0 status */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs tabular-nums">
                <span className="rounded bg-rose-50 text-rose-800 px-2 py-0.5 font-semibold">
                  W {summary.womenAvailable}/{summary.womenTotal}
                </span>
                <span className="rounded bg-sky-50 text-sky-800 px-2 py-0.5 font-semibold">
                  M {summary.menAvailable}/{summary.menTotal}
                </span>
                {!match.isBye && (
                  <span
                    className={`rounded px-2 py-0.5 font-semibold ${
                      hasLineIssue
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {analysis.hasAssignedLineup
                      ? analysis.assignedHasErrors
                        ? 'Lineup > ' + limitLabel + ' / incomplete'
                        : `${analysis.assignedValidCount}/${analysis.requiredLines} lines set`
                      : `${Math.min(analysis.maxLegalLines, analysis.requiredLines)}/${analysis.requiredLines} lines ≤ ${limitLabel}`}
                  </span>
                )}
              </div>

              {isOpen && (
                <div className="mt-3 pt-3 border-t border-stone-100 space-y-3">
                  {analysis.hasAssignedLineup && (
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-stone-500 uppercase tracking-wide text-[11px]">
                        Assigned Courts (≤ {limitLabel})
                      </p>
                      {analysis.assignedLines.map((line) => (
                        <div
                          key={line.lineKey}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 ${
                            line.isValid
                              ? getAssignedCourtRowClasses(line.lineLabel)
                              : 'bg-red-50 text-red-800'
                          }`}
                        >
                          <span>
                            <strong>{line.lineLabel}:</strong>{' '}
                            {line.women[0]?.name ?? 'Missing W'} ({line.women[0]?.rank ?? '—'}) +{' '}
                            {line.men[0]?.name ?? 'Missing M'} ({line.men[0]?.rank ?? '—'})
                          </span>
                          <span className="font-bold tabular-nums">
                            {line.issue ??
                              (line.combinedRating !== null
                                ? formatRating(line.combinedRating)
                                : '')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {!analysis.hasAssignedLineup && analysis.shortfallReason && !match.isBye && (
                    <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      {analysis.shortfallReason}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <CompactRosterGroup title="Women" players={women} colIndex={match.colIndex} />
                    <CompactRosterGroup title="Men" players={men} colIndex={match.colIndex} />
                  </div>
                </div>
              )}
            </div>
          </article>
        );
      })}

      {/* Compact Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-500 px-1">
        {schedule.legend.map((item, idx) => (
          <span key={idx} className="inline-flex items-center gap-1.5">
            {item.isYellow && (
              <span className="inline-block h-3 w-3 rounded-xs bg-[#fef08a] border border-amber-400" />
            )}
            {/^x\s*=/i.test(item.text.trim()) && (
              <span className="inline-block rounded bg-red-50 text-red-700 px-1 py-0.2 text-[10px] font-bold leading-tight">
                X
              </span>
            )}
            {/^\?\s*=/i.test(item.text.trim()) && (
              <span className="inline-block rounded bg-amber-50 border border-amber-200 text-amber-800 px-1 py-0.2 text-[10px] font-bold leading-tight">
                ?
              </span>
            )}
            {/^line\s*#\?\s*=/i.test(item.text.trim()) && (
              <span className="inline-block rounded bg-emerald-100 border border-dashed border-emerald-500 text-emerald-900 px-1 py-0.2 text-[10px] font-bold leading-tight">
                L?
              </span>
            )}
            <span>{item.text}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function CompactRosterGroup({
  title,
  players,
  colIndex,
}: {
  title: string;
  players: PlayerRow[];
  colIndex: number;
}) {
  return (
    <div className="rounded-lg border border-stone-200/80 overflow-hidden">
      <div className="bg-stone-50 px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-stone-200/70">
        <span className="font-bold text-stone-600">{title}</span>
        <span className="text-[10px] font-semibold text-stone-500">
          Games: 1st / 2nd (Total)
        </span>
      </div>
      <ul className="divide-y divide-stone-100 bg-white">
        {players.map((p) => {
          const cell = p.cells[colIndex];
          return (
            <li key={p.id} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-stone-400 font-semibold tabular-nums w-6">{p.rank}</span>
                <span className="truncate text-stone-800">{p.name}</span>
                <span
                  title={`1st Half: ${p.firstHalfMatches} · 2nd Half: ${p.secondHalfMatches} · Total: ${p.scheduledMatches}`}
                  className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-500 tabular-nums shrink-0"
                >
                  {p.firstHalfMatches}/{p.secondHalfMatches} ({p.scheduledMatches})
                </span>
              </div>
              {cell?.status === 'tentative' ? (
                <span
                  title="Questionable / Tentative"
                  className="inline-block rounded bg-amber-50 border border-amber-200 text-amber-800 px-1.5 py-0.5 text-[11px] font-bold shrink-0"
                >
                  {cell.label}
                </span>
              ) : cell?.isTentativeLineup ? (
                <span
                  title="Tentative lineup"
                  className={`rounded border border-dashed px-1.5 py-0.5 text-[11px] font-semibold shrink-0 ${getAssignedTextClass(cell.label)} border-current/50 bg-stone-50`}
                >
                  {cell.label}
                </span>
              ) : (
                <span
                  className={`font-semibold shrink-0 ${
                    cell?.status === 'unavailable'
                      ? 'text-red-600'
                      : cell?.status === 'assigned'
                        ? getAssignedTextClass(cell.label)
                        : 'text-stone-400 font-normal'
                  }`}
                >
                  {cell?.label || 'Avail'}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
