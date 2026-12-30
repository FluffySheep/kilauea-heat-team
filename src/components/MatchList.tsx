import { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, ChevronDown, ChevronUp, CircleDot, Clock } from 'lucide-react';
import type { ParsedSchedule, PlayerRow } from '../types/schedule';
import {
  formatCourtsLabel,
  getAssignedLineNumber,
  getMatchAvailabilitySummary,
  getMatchConfirmationSummary,
  getVisibleScheduleMatches,
} from '../lib/sheetParser';
import {
  analyzeMatchPairings,
  formatRating,
  inferMaxCombinedRating,
} from '../lib/mixedDoubles';
import {
  computeScheduleBallPlan,
  type PlayerBallUseAssignment,
} from '../lib/ballAssignments';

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
  const ballPlan = computeScheduleBallPlan(schedule);
  const hasAnyWarningIcons = matches.some((m) =>
    schedule.players.some((p) => Boolean(p.cells[m.colIndex]?.hasWarning))
  );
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
    <div className="space-y-2.5 print:space-y-2">
      <div className="space-y-2.5 print-match-list">
      {matches.map((match) => {
        const summary = getMatchAvailabilitySummary(schedule.players, match.colIndex);
        const analysis = analyzeMatchPairings(schedule.players, match.colIndex, maxCombined);
        const confSummary = getMatchConfirmationSummary(schedule.players, match.colIndex);
        const showConfirmations =
          !match.isBye &&
          analysis.hasAssignedLineup &&
          (match.isNext || confSummary.confirmedCount > 0);
        const matchBallPlan = ballPlan.byMatchCol[match.colIndex];
        const isOpen = Boolean(expanded[match.colIndex]);
        const hasLineIssue = analysis.hasAssignedLineup
          ? analysis.assignedHasErrors
          : !analysis.canFieldFullMatch;

        return (
          <article
            key={match.colIndex}
            className={`rounded-xl border overflow-hidden print:break-inside-avoid print:rounded-none print:border-stone-300 ${
              match.hasScheduleChange
                ? 'border-amber-300 bg-white'
                : match.isNext
                  ? 'border-[#d94e34]/50 bg-white'
                  : match.isTentativeMatch
                    ? 'border-gray-300 bg-gray-100/90'
                    : 'border-stone-200 bg-white'
            }`}
          >
            <div className="p-3 space-y-1.5 print:p-2.5 print:space-y-1.5">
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
                    {!match.isBye && match.venueType === 'home' && (
                      <span className="rounded bg-emerald-50 border border-emerald-200 text-emerald-800 px-1.5 py-0.5 text-[10px] font-semibold">
                        Home · Our Balls
                      </span>
                    )}
                    {!match.isBye && match.venueType === 'away' && (
                      <span className="rounded bg-slate-100 border border-slate-300 text-slate-700 px-1.5 py-0.5 text-[10px] font-semibold">
                        Away · Opp Balls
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
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-50 shrink-0 cursor-pointer print:hidden"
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
                  {match.courts && (
                    <>
                      <span className="text-stone-300">·</span>
                      <span
                        className={
                          match.changedFields.includes('Courts')
                            ? 'bg-[#fef08a] text-amber-950 font-semibold px-1.5 py-0.5 rounded whitespace-nowrap'
                            : 'rounded bg-sky-50 border border-sky-200/80 text-sky-900 font-semibold px-1.5 py-0.5 whitespace-nowrap'
                        }
                      >
                        {formatCourtsLabel(match.courts)}
                      </span>
                    </>
                  )}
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
                {showConfirmations && (
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold ${
                      confSummary.allConfirmed
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                        : 'bg-amber-50 border border-amber-200 text-amber-800'
                    }`}
                  >
                    {confSummary.allConfirmed ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                    ) : (
                      <Clock className="h-3 w-3 shrink-0" />
                    )}
                    <span>
                      {confSummary.confirmedCount}/{confSummary.totalAssigned} confirmed
                    </span>
                  </span>
                )}
              </div>

              {!match.isBye && match.venueType === 'away' && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-700">
                  Away game — opponent provides balls (do not use ours)
                </div>
              )}

              {!match.isBye && match.venueType === 'home' && (
                <div
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium flex flex-wrap items-center gap-x-2 gap-y-1 ${
                    matchBallPlan &&
                    matchBallPlan.providers.length === 0 &&
                    matchBallPlan.courtsNeedingBalls.length > 0
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-lime-50 border-lime-200 text-emerald-900'
                  }`}
                >
                  {matchBallPlan && matchBallPlan.providers.length > 0 ? (
                    <>
                      <span>
                        <strong>Use balls:</strong>{' '}
                        {matchBallPlan.providers.map((p) => p.playerName).join(', ')}
                      </span>
                      {matchBallPlan.courtsNeedingBalls.length > 0 && (
                        <span className="text-amber-800 font-semibold">
                          · Needs balls: {matchBallPlan.courtsNeedingBalls.join(', ')}
                        </span>
                      )}
                    </>
                  ) : matchBallPlan && matchBallPlan.courtsNeedingBalls.length > 0 ? (
                    <span>
                      <strong>Home</strong> — needs balls for{' '}
                      {matchBallPlan.courtsNeedingBalls.join(', ')}
                    </span>
                  ) : (
                    <span>Home game — our team provides balls</span>
                  )}
                </div>
              )}

              {(isOpen || analysis.hasAssignedLineup) && (
                <div
                  className={
                    isOpen
                      ? 'mt-2 pt-2 border-t border-stone-100 space-y-2 print:mt-1.5 print:pt-1.5 print:space-y-1'
                      : 'hidden print:block print:mt-1.5 print:pt-1.5 print:space-y-1 print:border-t print:border-stone-100'
                  }
                >
                  {analysis.hasAssignedLineup && (
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-stone-500 uppercase tracking-wide text-[11px]">
                        Assigned Courts (≤ {limitLabel})
                      </p>
                      {analysis.assignedLines.map((line) => {
                        const courtPlan =
                          match.venueType === 'home'
                            ? matchBallPlan?.courts[line.lineKey]
                            : undefined;
                        const woman = line.women[0];
                        const man = line.men[0];
                        return (
                          <div
                            key={line.lineKey}
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1 ${
                              line.isValid
                                ? getAssignedCourtRowClasses(line.lineLabel)
                                : 'bg-red-50 text-red-800'
                            }`}
                          >
                            <span className="inline-flex flex-wrap items-center gap-1">
                              <strong>{line.lineLabel}:</strong>
                              <span className="inline-flex items-center gap-1">
                                <span>
                                  {woman?.name ?? 'Missing W'} ({woman?.rank ?? '—'})
                                </span>
                                {showConfirmations && woman && (
                                  <span
                                    title={
                                      woman.cells[match.colIndex]?.isConfirmed
                                        ? 'Confirmed playing'
                                        : 'Pending confirmation'
                                    }
                                    className={`inline-flex items-center rounded px-1 py-0 text-[9.5px] font-bold whitespace-nowrap print:hidden ${
                                      woman.cells[match.colIndex]?.isConfirmed
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {woman.cells[match.colIndex]?.isConfirmed ? '✓' : 'Pending'}
                                  </span>
                                )}
                                {woman?.cells[match.colIndex]?.hasWarning && (
                                  <span
                                    title="Unsure / backup ready"
                                    className="inline-flex items-center rounded bg-amber-100 text-amber-800 px-1 py-0 text-[9.5px] font-bold"
                                  >
                                    <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                  </span>
                                )}
                              </span>
                              {woman && courtPlan?.providerId === woman.id && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-lime-100 border border-lime-400 text-lime-900 px-1.5 py-0 text-[10px] font-bold whitespace-nowrap">
                                  <CircleDot className="h-2.5 w-2.5 shrink-0" />
                                  <span>Use balls</span>
                                </span>
                              )}
                              <span>+</span>
                              <span className="inline-flex items-center gap-1">
                                <span>
                                  {man?.name ?? 'Missing M'} ({man?.rank ?? '—'})
                                </span>
                                {showConfirmations && man && (
                                  <span
                                    title={
                                      man.cells[match.colIndex]?.isConfirmed
                                        ? 'Confirmed playing'
                                        : 'Pending confirmation'
                                    }
                                    className={`inline-flex items-center rounded px-1 py-0 text-[9.5px] font-bold whitespace-nowrap print:hidden ${
                                      man.cells[match.colIndex]?.isConfirmed
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {man.cells[match.colIndex]?.isConfirmed ? '✓' : 'Pending'}
                                  </span>
                                )}
                                {man?.cells[match.colIndex]?.hasWarning && (
                                  <span
                                    title="Unsure / backup ready"
                                    className="inline-flex items-center rounded bg-amber-100 text-amber-800 px-1 py-0 text-[9.5px] font-bold"
                                  >
                                    <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                  </span>
                                )}
                              </span>
                              {man && courtPlan?.providerId === man.id && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-lime-100 border border-lime-400 text-lime-900 px-1.5 py-0 text-[10px] font-bold whitespace-nowrap">
                                  <CircleDot className="h-2.5 w-2.5 shrink-0" />
                                  <span>Use balls</span>
                                </span>
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-bold tabular-nums">
                              <span>
                                {line.issue ??
                                  (line.combinedRating !== null
                                    ? formatRating(line.combinedRating)
                                    : '')}
                              </span>
                              {courtPlan?.needsBalls && (
                                <span className="rounded bg-amber-100 border border-amber-300 text-amber-900 px-1.5 py-0 text-[10px] font-bold whitespace-nowrap">
                                  Needs balls
                                </span>
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {isOpen && !analysis.hasAssignedLineup && analysis.shortfallReason && !match.isBye && (
                    <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 print:hidden">
                      {analysis.shortfallReason}
                    </p>
                  )}

                  {isOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs print:hidden">
                    <CompactRosterGroup
                      title="Women"
                      players={women}
                      colIndex={match.colIndex}
                      providersByPlayerId={
                        match.venueType === 'home' ? matchBallPlan?.providersByPlayerId : undefined
                      }
                    />
                    <CompactRosterGroup
                      title="Men"
                      players={men}
                      colIndex={match.colIndex}
                      providersByPlayerId={
                        match.venueType === 'home' ? matchBallPlan?.providersByPlayerId : undefined
                      }
                    />
                  </div>
                  )}
                </div>
              )}
            </div>
          </article>
        );
      })}
      </div>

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
                Line
              </span>
            )}
            {/^line\s*#\s*[✓✔✅]\s*=/i.test(item.text.trim()) && (
              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 text-white px-1 py-0.2 text-[10px] font-bold leading-tight">
                <span>L</span>
                <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
              </span>
            )}
            <span>{item.text}</span>
          </span>
        ))}
        {hasAnyWarningIcons && (
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
            <span>= Unsure / backup ready</span>
          </span>
        )}
      </div>
    </div>
  );
}

function CompactRosterGroup({
  title,
  players,
  colIndex,
  providersByPlayerId,
}: {
  title: string;
  players: PlayerRow[];
  colIndex: number;
  providersByPlayerId?: Record<string, PlayerBallUseAssignment>;
}) {
  return (
    <div className="rounded-lg border border-stone-200/80 overflow-hidden">
      <div className="bg-stone-50 px-2 py-1 flex items-center justify-between gap-2 border-b border-stone-200/70">
        <span className="font-bold text-stone-600">{title}</span>
        <span className="text-[10px] font-semibold text-stone-500">
          Games
        </span>
      </div>
      <ul className="divide-y divide-stone-100 bg-white">
        {players.map((p) => {
          const cell = p.cells[colIndex];
          const isBallProvider = Boolean(providersByPlayerId?.[p.id]);
          return (
            <li key={p.id} className="px-2 py-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-stone-400 font-semibold tabular-nums w-6">{p.rank}</span>
                <span className="truncate text-stone-800">{p.name}</span>
                <span
                  title={`${p.scheduledMatches} scheduled games`}
                  className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600 tabular-nums shrink-0"
                >
                  {p.scheduledMatches}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {isBallProvider && (
                  <span
                    title="Use your balls (Home game)"
                    className="inline-flex items-center gap-0.5 rounded bg-lime-100 border border-lime-400 text-lime-900 px-1 py-0 text-[9.5px] font-bold leading-tight whitespace-nowrap"
                  >
                    <CircleDot className="h-2.5 w-2.5 shrink-0" />
                    <span>Use ball</span>
                  </span>
                )}
                {cell?.status === 'tentative' ? (
                  <span
                    title="Questionable / Tentative"
                    className="inline-block rounded bg-amber-50 border border-amber-200 text-amber-800 px-1.5 py-0.5 text-[11px] font-bold shrink-0"
                  >
                    {cell.label}
                  </span>
                ) : cell?.isTentativeLineup ? (
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <span
                      title="Tentative lineup"
                      className={`rounded border border-dashed px-1.5 py-0.5 text-[11px] font-semibold shrink-0 ${getAssignedTextClass(cell.label)} border-current/50 bg-stone-50`}
                    >
                      {cell.label}
                    </span>
                    {cell.hasWarning && (
                      <span
                        title="Unsure / backup ready"
                        className="inline-flex items-center text-amber-600"
                      >
                        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </span>
                    )}
                  </span>
                ) : (
                  <span
                    title={cell?.isConfirmed ? 'Confirmed playing' : undefined}
                    className={`inline-flex items-center gap-0.5 font-semibold shrink-0 ${
                      cell?.status === 'unavailable'
                        ? 'text-red-600'
                        : cell?.status === 'assigned'
                          ? getAssignedTextClass(cell.label)
                          : 'text-stone-400 font-normal'
                    }`}
                  >
                    <span>{cell?.label || 'Avail'}</span>
                    {cell?.status === 'assigned' && cell.isConfirmed && (
                      <Check className="h-3 w-3 shrink-0 stroke-[3]" aria-hidden="true" />
                    )}
                    {cell?.status === 'assigned' && cell.hasWarning && (
                      <span
                        title="Unsure / backup ready"
                        className="inline-flex items-center text-amber-600"
                      >
                        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </span>
                    )}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
