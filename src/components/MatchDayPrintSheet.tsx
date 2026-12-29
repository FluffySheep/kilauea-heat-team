import { AlertTriangle, CircleDot } from 'lucide-react';
import type {
  MatchColumn,
  ParsedSchedule,
  PlayerGroup,
} from '../types/schedule';
import { formatRating } from '../lib/mixedDoubles';
import { formatCourtsLabel } from '../lib/sheetParser';
import {
  buildMatchDayExportData,
  getGridMatchesWithInterveningByes,
  type MatchDayLayout,
  type MatchDayPlayerWithBalls,
  type MatchDaySingleMatchData,
} from '../lib/matchDayExport';
import { ScheduleTable } from './ScheduleTable';

interface MatchDayPrintSheetProps {
  schedule: ParsedSchedule;
  match?: MatchColumn;
  matches?: MatchColumn[];
  layout?: MatchDayLayout;
}

function getLineRowClasses(
  lineNumber: 1 | 2 | 3 | null,
  isValid: boolean,
  isTentative: boolean
): string {
  if (!isValid) return 'bg-red-50 border-red-200 text-red-900';
  if (isTentative) return 'bg-gray-100 border-gray-300 text-stone-900';
  switch (lineNumber) {
    case 1:
      return 'bg-emerald-50 border-emerald-200 text-emerald-950';
    case 2:
      return 'bg-blue-50 border-blue-200 text-blue-950';
    case 3:
      return 'bg-violet-50 border-violet-200 text-violet-950';
    default:
      return 'bg-emerald-50 border-emerald-200 text-emerald-950';
  }
}

function getLinePillClasses(lineNumber: 1 | 2 | 3 | null, isTentative: boolean): string {
  if (isTentative) {
    switch (lineNumber) {
      case 1:
        return 'bg-emerald-100 text-emerald-900 border border-dashed border-emerald-500';
      case 2:
        return 'bg-blue-100 text-blue-900 border border-dashed border-blue-500';
      case 3:
        return 'bg-violet-100 text-violet-900 border border-dashed border-violet-500';
      default:
        return 'bg-emerald-100 text-emerald-900 border border-dashed border-emerald-500';
    }
  }
  switch (lineNumber) {
    case 1:
      return 'bg-emerald-600 text-white';
    case 2:
      return 'bg-blue-600 text-white';
    case 3:
      return 'bg-violet-600 text-white';
    default:
      return 'bg-emerald-600 text-white';
  }
}

function getSectionHeaderClasses(group: PlayerGroup): string {
  switch (group) {
    case 'women':
      return 'bg-rose-50 text-rose-900';
    case 'men':
      return 'bg-sky-50 text-sky-900';
    default:
      return 'bg-stone-100 text-stone-800';
  }
}

function getCountTextClass(onHand: number, targetPerPlayer: number): string {
  if (onHand >= targetPerPlayer) return 'text-emerald-700';
  if (onHand > 0) return 'text-amber-800';
  return 'text-stone-400';
}

function formatRosterSummaryItem(entry: MatchDayPlayerWithBalls): string {
  const rank = entry.player.rank ? ` (${entry.player.rank})` : '';
  return `${entry.player.name}${rank}`;
}

export function MatchDayPrintSheet({
  schedule,
  match,
  matches,
  layout = 'list',
}: MatchDayPrintSheetProps) {
  const targetMatches =
    matches && matches.length > 0 ? matches : match ? [match] : [];
  if (targetMatches.length === 0) return null;

  const data = buildMatchDayExportData(schedule, targetMatches);
  const gridMatches = getGridMatchesWithInterveningByes(schedule, targetMatches);
  const { balls } = data;
  const limitLabel = formatRating(data.maxCombinedRating);
  const isMultiWeek = data.matches.length > 1;

  return (
    <div className="space-y-3 print:space-y-1.5 text-stone-900">
      {/* Selected Weeks Grid Matrix */}
      {(layout === 'grid' || layout === 'both') && (
        <section
          data-testid="print-selected-weeks-grid"
          className="break-inside-avoid"
        >
          <ScheduleTable schedule={schedule} matches={gridMatches} />
        </section>
      )}

      {/* Upcoming Match & Lineup Cards */}
      {(layout === 'list' || layout === 'both') && (
        <div data-testid="print-selected-weeks-list" className="space-y-3">
          {data.matches.map((matchData) => (
            <MatchLineupCard
              key={matchData.match.colIndex}
              matchData={matchData}
              limitLabel={limitLabel}
            />
          ))}
        </div>
      )}

      {/* Simplified Team Balls Left Section */}
      <section className="space-y-1.5 break-inside-avoid">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-stone-900">
            Team Balls Left
          </h2>
          {balls.hasBallsData && (
            <span className="text-[10px] font-bold text-stone-700 tabular-nums">
              Total: {balls.totalOnHand} left
            </span>
          )}
        </div>

        {!balls.hasBallsData ? (
          <div className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-2.5 text-[11px] text-stone-600">
            {balls.hasBallsSheet
              ? 'No ball counts recorded yet.'
              : 'Balls tab is not synced yet.'}
          </div>
        ) : (
          <div
            className={`grid ${
              balls.sections.length >= 2 ? 'grid-cols-2 gap-2' : 'grid-cols-1'
            } items-start`}
          >
            {balls.sections.map((section) => (
              <div
                key={section.label}
                className="rounded-lg border border-stone-300 bg-white overflow-hidden break-inside-avoid"
              >
                <table className="w-full border-collapse text-left print-match-day-table">
                  <thead>
                    <tr className={`border-b border-stone-200 ${getSectionHeaderClasses(section.group)}`}>
                      <th className="font-bold uppercase tracking-wide text-[9px]">
                        {section.label}
                      </th>
                      <th className="font-bold uppercase tracking-wide text-[9px] text-right whitespace-nowrap">
                        Games
                      </th>
                      <th className="font-bold uppercase tracking-wide text-[9px] text-right whitespace-nowrap">
                        Balls Left
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {section.rows.map((row) => (
                      <tr key={row.id} className="border-b border-stone-100 last:border-b-0">
                        <td className="font-medium text-stone-900">
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            {row.rank && (
                              <span className="text-[9px] font-semibold text-stone-400 tabular-nums">
                                {row.rank}
                              </span>
                            )}
                            <span>{row.name}</span>
                            {row.useBallsDates.length > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-lime-100 border border-lime-400 text-lime-900 px-1 py-0 text-[8px] font-bold leading-tight whitespace-nowrap">
                                <CircleDot className="h-2 w-2 shrink-0" />
                                <span>
                                  {isMultiWeek
                                    ? `Use (${row.useBallsDates.join(', ')})`
                                    : 'Use'}
                                </span>
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="text-right font-semibold text-stone-700 tabular-nums whitespace-nowrap">
                          {row.scheduledMatches}
                        </td>
                        <td
                          className={`text-right font-extrabold tabular-nums whitespace-nowrap ${getCountTextClass(
                            row.onHand,
                            balls.targetPerPlayer
                          )}`}
                        >
                          {row.onHand}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function MatchLineupCard({
  matchData,
  limitLabel,
}: {
  matchData: MatchDaySingleMatchData;
  limitLabel: string;
}) {
  const { match, ballPlan } = matchData;
  const isHome = !match.isBye && match.venueType === 'home';
  const isAway = !match.isBye && match.venueType === 'away';
  const hasLineIssue = matchData.hasAssignedLineup
    ? matchData.assignedHasErrors
    : matchData.maxLegalLines < matchData.requiredLines;
  const hasAnyAssigned =
    matchData.lines.length > 0 || matchData.unbucketedAssigned.length > 0;

  const subsList = [
    ...matchData.availableWomen,
    ...matchData.availableMen,
    ...matchData.availableOther,
  ];
  const hasFooterNotes =
    (matchData.hasAssignedLineup && subsList.length > 0) ||
    matchData.questionablePlayers.length > 0 ||
    matchData.unavailablePlayers.length > 0;

  return (
    <section
      className={`rounded-lg border overflow-hidden break-inside-avoid ${
        match.hasScheduleChange
          ? 'border-amber-300'
          : match.isNext
            ? 'border-[#d94e34]/40'
            : match.isTentativeMatch
              ? 'border-gray-300'
              : 'border-stone-300'
      }`}
    >
      <div
        className={`px-3 py-2 border-b border-stone-200 space-y-1 ${
          match.isTentativeMatch
            ? 'bg-gray-100'
            : match.isNext
              ? 'bg-[#fff5f2]'
              : 'bg-stone-50'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`text-sm font-extrabold tabular-nums ${
                match.changedFields.includes('Date')
                  ? 'bg-[#fef08a] text-amber-950 px-1.5 py-0.5 rounded'
                  : 'text-stone-900'
              }`}
            >
              {match.weekdayLabel
                ? `${match.weekdayLabel}, ${match.dateLabel}`
                : match.dateLabel}
            </span>
            {match.isNext && (
              <span className="rounded bg-[#d94e34] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                Next
              </span>
            )}
            {match.half === 'first' && (
              <span className="rounded bg-emerald-50 border border-emerald-200 text-emerald-800 px-1.5 py-0.5 text-[9px] font-bold">
                1st Half
              </span>
            )}
            {match.half === 'second' && (
              <span
                className={
                  match.isTentativeMatch
                    ? 'rounded bg-gray-200 border border-gray-300 text-gray-800 px-1.5 py-0.5 text-[9px] font-bold'
                    : 'rounded bg-amber-50 border border-amber-200 text-amber-900 px-1.5 py-0.5 text-[9px] font-bold'
                }
              >
                {match.isTentativeMatch ? '2nd Half · Tentative' : '2nd Half'}
              </span>
            )}
            {match.hasScheduleChange && (
              <span className="rounded bg-[#fef08a] border border-amber-300 px-1.5 py-0.5 text-[9px] font-bold text-amber-950">
                Schedule Change
              </span>
            )}
            {isHome && (
              <span className="rounded bg-emerald-50 border border-emerald-200 text-emerald-800 px-1.5 py-0.5 text-[9px] font-bold">
                Home · Our Balls
              </span>
            )}
            {isAway && (
              <span className="rounded bg-slate-100 border border-slate-300 text-slate-700 px-1.5 py-0.5 text-[9px] font-bold">
                Away · Opp Balls
              </span>
            )}
          </div>

          <div className="text-sm font-bold">
            {match.isBye ? (
              <span className="text-stone-400">BYE</span>
            ) : match.vsTeam ? (
              <span
                className={
                  match.changedFields.includes('Opponent')
                    ? 'bg-[#fef08a] text-amber-950 px-1.5 py-0.5 rounded'
                    : 'text-stone-900'
                }
              >
                vs {match.vsTeam}
              </span>
            ) : (
              <span className="text-stone-400 font-normal">Opponent TBD</span>
            )}
          </div>
        </div>

        {!match.isBye && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
            <div className="flex flex-wrap items-center gap-1.5 text-stone-700">
              <span
                className={
                  match.changedFields.includes('Time')
                    ? 'bg-[#fef08a] text-amber-950 font-semibold px-1 rounded'
                    : 'font-semibold'
                }
              >
                {match.time || 'Time TBD'}
              </span>
              <span className="text-stone-300">·</span>
              <span
                className={
                  match.changedFields.includes('Location')
                    ? 'bg-[#fef08a] text-amber-950 font-semibold px-1 rounded'
                    : 'font-semibold'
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
                        ? 'bg-[#fef08a] text-amber-950 font-semibold px-1 rounded whitespace-nowrap'
                        : 'rounded bg-sky-50 border border-sky-200 text-sky-900 font-semibold px-1.5 py-0 text-[10px] whitespace-nowrap'
                    }
                  >
                    {formatCourtsLabel(match.courts)}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-bold">
              <span className="rounded bg-rose-50 border border-rose-200 text-rose-800 px-1.5 py-0.5">
                W {matchData.availabilitySummary.womenAvailable}/
                {matchData.availabilitySummary.womenTotal}
              </span>
              <span className="rounded bg-sky-50 border border-sky-200 text-sky-800 px-1.5 py-0.5">
                M {matchData.availabilitySummary.menAvailable}/
                {matchData.availabilitySummary.menTotal}
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 ${
                  hasLineIssue
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                {matchData.hasAssignedLineup
                  ? matchData.assignedHasErrors
                    ? `Lineup > ${limitLabel} / incomplete`
                    : `${matchData.assignedValidCount}/${matchData.requiredLines} lines set`
                  : `${Math.min(matchData.maxLegalLines, matchData.requiredLines)}/${matchData.requiredLines} lines ≤ ${limitLabel}`}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="p-2.5 space-y-2 bg-white">
        {isAway && (
          <div className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-700">
            Away game — opponent provides balls (do not use our balls)
          </div>
        )}

        {isHome &&
          (ballPlan.providers.length > 0 || ballPlan.courtsNeedingBalls.length > 0) && (
            <div
              className={`rounded-md border px-2.5 py-1.5 text-[10.5px] font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                ballPlan.providers.length === 0 && ballPlan.courtsNeedingBalls.length > 0
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-lime-300 bg-lime-50 text-emerald-950'
              }`}
            >
              <span className="font-bold">Use balls:</span>
              {ballPlan.providers.length > 0 && (
                <span>
                  {ballPlan.providers
                    .map((p) => `${p.lineLabel}: ${p.playerName}`)
                    .join(' · ')}
                </span>
              )}
              {ballPlan.courtsNeedingBalls.length > 0 && (
                <span className="font-bold text-amber-800">
                  {ballPlan.providers.length > 0 ? '· ' : ''}
                  {ballPlan.courtsNeedingBalls.map((l) => `${l}: Needs balls`).join(' · ')}
                </span>
              )}
            </div>
          )}

        {hasAnyAssigned ? (
          <div className="space-y-1.5">
            {matchData.lines.length > 0 && (
              <>
                <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-stone-500 px-1">
                  <span>Assigned Lineup (≤ {limitLabel})</span>
                  <span>Rating</span>
                </div>
                <div className="space-y-1">
                  {matchData.lines.map((line) => (
                    <div
                      key={line.lineKey}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px] ${getLineRowClasses(
                        line.lineNumber,
                        line.isValid,
                        line.isTentative
                      )}`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[9.5px] font-bold whitespace-nowrap ${getLinePillClasses(
                            line.lineNumber,
                            line.isTentative
                          )}`}
                        >
                          {line.displayLabel}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {line.women.length > 0 ? (
                            <>
                              <span className="font-semibold">
                                {line.women
                                  .map(
                                    (m) =>
                                      `${m.player.name}${m.player.rank ? ` (${m.player.rank})` : ''}`
                                  )
                                  .join(', ')}
                              </span>
                              {line.women.some((m) => m.player.cells[match.colIndex]?.hasWarning) && (
                                <span
                                  title="Unsure / backup ready"
                                  className="inline-flex items-center rounded bg-amber-100 border border-amber-300 text-amber-900 px-1 py-0 text-[9px] font-bold"
                                >
                                  <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                </span>
                              )}
                              {isHome &&
                                line.ballProviderId &&
                                line.women.some((m) => m.player.id === line.ballProviderId) && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-lime-100 border border-lime-400 text-lime-900 px-1.5 py-0 text-[9px] font-bold whitespace-nowrap">
                                    <CircleDot className="h-2.5 w-2.5 shrink-0" />
                                    <span>Use balls</span>
                                  </span>
                                )}
                            </>
                          ) : (
                            <span className="font-semibold text-red-700">Missing W</span>
                          )}
                        </span>
                        <span className="text-stone-400 font-bold">+</span>
                        <span className="inline-flex items-center gap-1">
                          {line.men.length > 0 ? (
                            <>
                              <span className="font-semibold">
                                {line.men
                                  .map(
                                    (m) =>
                                      `${m.player.name}${m.player.rank ? ` (${m.player.rank})` : ''}`
                                  )
                                  .join(', ')}
                              </span>
                              {line.men.some((m) => m.player.cells[match.colIndex]?.hasWarning) && (
                                <span
                                  title="Unsure / backup ready"
                                  className="inline-flex items-center rounded bg-amber-100 border border-amber-300 text-amber-900 px-1 py-0 text-[9px] font-bold"
                                >
                                  <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                </span>
                              )}
                              {isHome &&
                                line.ballProviderId &&
                                line.men.some((m) => m.player.id === line.ballProviderId) && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-lime-100 border border-lime-400 text-lime-900 px-1.5 py-0 text-[9px] font-bold whitespace-nowrap">
                                    <CircleDot className="h-2.5 w-2.5 shrink-0" />
                                    <span>Use balls</span>
                                  </span>
                                )}
                            </>
                          ) : (
                            <span className="font-semibold text-red-700">Missing M</span>
                          )}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 tabular-nums shrink-0">
                        <span
                          className={`font-bold ${line.isValid ? 'text-stone-900' : 'text-red-700'}`}
                        >
                          {line.issue ??
                            (line.combinedRating !== null
                              ? formatRating(line.combinedRating)
                              : '')}
                        </span>
                        {isHome && line.needsBalls && (
                          <span className="rounded bg-amber-100 border border-amber-300 text-amber-900 px-1.5 py-0 text-[9px] font-bold whitespace-nowrap">
                            Needs balls
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {matchData.unbucketedAssigned.map((entry) => (
              <div
                key={entry.player.id}
                className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px]"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-600 text-white px-1.5 py-0.5 text-[9px] font-bold">
                    {entry.label}
                  </span>
                  <span className="font-semibold text-stone-900">
                    {entry.player.name}
                    {entry.player.rank ? ` (${entry.player.rank})` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
              <p className="font-bold">Lineup not assigned yet</p>
              {matchData.shortfallReason && !match.isBye && (
                <p className="text-[10px] mt-0.5">{matchData.shortfallReason}</p>
              )}
            </div>

            {!match.isBye && (
              <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                <AvailableListCard
                  title={`Available Women (${matchData.availableWomen.length})`}
                  headerClass="bg-rose-50 text-rose-900"
                  players={matchData.availableWomen}
                />
                <AvailableListCard
                  title={`Available Men (${matchData.availableMen.length})`}
                  headerClass="bg-sky-50 text-sky-900"
                  players={matchData.availableMen}
                />
              </div>
            )}
          </div>
        )}

        {hasFooterNotes && (
          <div className="pt-1.5 border-t border-stone-100 space-y-0.5 text-[10px] leading-snug text-stone-700">
            {matchData.hasAssignedLineup && subsList.length > 0 && (
              <p>
                <span className="font-bold text-emerald-800">Subs / Available:</span>{' '}
                {subsList.map(formatRosterSummaryItem).join(', ')}
              </p>
            )}
            {matchData.questionablePlayers.length > 0 && (
              <p>
                <span className="font-bold text-amber-800">Questionable (?):</span>{' '}
                {matchData.questionablePlayers.map(formatRosterSummaryItem).join(', ')}
              </p>
            )}
            {matchData.unavailablePlayers.length > 0 && (
              <p>
                <span className="font-bold text-red-700">Unavailable (X):</span>{' '}
                {matchData.unavailablePlayers.map(formatRosterSummaryItem).join(', ')}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function AvailableListCard({
  title,
  headerClass,
  players,
}: {
  title: string;
  headerClass: string;
  players: MatchDayPlayerWithBalls[];
}) {
  return (
    <div className="rounded-md border border-stone-200 overflow-hidden">
      <div className={`px-2 py-1 text-[9.5px] font-bold uppercase tracking-wide ${headerClass}`}>
        {title}
      </div>
      {players.length === 0 ? (
        <p className="px-2 py-1.5 text-[10px] text-stone-400">None available</p>
      ) : (
        <ul className="divide-y divide-stone-100 bg-white">
          {players.map((entry) => (
            <li
              key={entry.player.id}
              className="px-2 py-1 flex items-center gap-1.5"
            >
              <span className="text-stone-400 font-semibold tabular-nums">
                {entry.player.rank || '—'}
              </span>
              <span className="text-stone-800 truncate">{entry.player.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
