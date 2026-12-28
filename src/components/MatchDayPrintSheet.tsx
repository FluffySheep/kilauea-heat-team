import { Fragment } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  XCircle,
} from 'lucide-react';
import type {
  BallActionType,
  BallStockStatus,
  MatchColumn,
  ParsedSchedule,
  PlayerBallBalance,
  PlayerGroup,
} from '../types/schedule';
import { formatRating } from '../lib/mixedDoubles';
import {
  buildMatchDayExportData,
  type MatchDayPlayerWithBalls,
  type MatchDaySingleMatchData,
} from '../lib/matchDayExport';

interface MatchDayPrintSheetProps {
  schedule: ParsedSchedule;
  match?: MatchColumn;
  matches?: MatchColumn[];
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

function getBallBadgeClasses(status: BallStockStatus): string {
  switch (status) {
    case 'stocked':
      return 'bg-emerald-50 border-emerald-200 text-emerald-700';
    case 'low':
      return 'bg-amber-50 border-amber-200 text-amber-800';
    case 'out':
      return 'bg-red-50 border-red-200 text-red-700';
    default:
      return 'bg-stone-100 border-stone-200 text-stone-600';
  }
}

function getActionBadgeClasses(action: BallActionType): string {
  switch (action) {
    case 'issued':
      return 'bg-sky-50 border-sky-200 text-sky-800';
    case 'refill':
      return 'bg-emerald-50 border-emerald-200 text-emerald-700';
    case 'used':
      return 'bg-amber-50 border-amber-200 text-amber-800';
    default:
      return 'bg-stone-100 border-stone-200 text-stone-700';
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

function BallCountPill({ balls }: { balls: PlayerBallBalance | null }) {
  const count = balls?.onHand ?? 0;
  const status = balls?.status ?? 'not_issued';
  return (
    <span
      className={`inline-block rounded-full border px-1.5 py-0 text-[9px] font-bold tabular-nums whitespace-nowrap ${getBallBadgeClasses(status)}`}
    >
      {count} {count === 1 ? 'ball' : 'balls'}
    </span>
  );
}

function formatRosterSummaryItem(
  entry: MatchDayPlayerWithBalls,
  hasBallsData: boolean
): string {
  const rank = entry.player.rank ? ` (${entry.player.rank})` : '';
  const ball = hasBallsData ? ` [${entry.balls?.onHand ?? 0}]` : '';
  return `${entry.player.name}${rank}${ball}`;
}

export function MatchDayPrintSheet({
  schedule,
  match,
  matches,
}: MatchDayPrintSheetProps) {
  const targetMatches =
    matches && matches.length > 0 ? matches : match ? [match] : [];
  if (targetMatches.length === 0) return null;

  const data = buildMatchDayExportData(schedule, targetMatches);
  const { balls } = data;
  const limitLabel = formatRating(data.maxCombinedRating);
  const isMultiWeek = data.matches.length > 1;
  const showMatchCol = data.matches.some(
    (m) => m.hasAssignedLineup || m.unbucketedAssigned.length > 0
  );

  return (
    <div className="space-y-3 text-stone-900">
      {/* Upcoming Match & Lineup Cards */}
      {data.matches.map((matchData) => (
        <MatchLineupCard
          key={matchData.match.colIndex}
          matchData={matchData}
          limitLabel={limitLabel}
          hasBallsData={balls.hasBallsData}
        />
      ))}

      {/* Ball Distribution Section */}
      <section className="space-y-2 break-inside-avoid">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-stone-900">
            Ball Distribution
          </h2>
          {balls.hasBallsData && (
            <span className="text-[10px] font-semibold text-stone-600 tabular-nums">
              Target: {balls.targetPerPlayer} / player
            </span>
          )}
        </div>

        {!balls.hasBallsData ? (
          <div className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-2.5 text-[11px] text-stone-600">
            {balls.hasBallsSheet
              ? 'No ball distribution entries recorded yet.'
              : 'Balls tab is not synced yet.'}
          </div>
        ) : (
          <>
            <div
              className={`grid ${
                balls.startingStock !== null ? 'grid-cols-5' : 'grid-cols-4'
              } gap-1.5 tabular-nums`}
            >
              <KpiBox
                label="Holding Balls"
                value={`${balls.holdingCount} of ${balls.totalPlayers}`}
                sub={`${balls.totalOnHand} ${balls.totalOnHand === 1 ? 'ball' : 'balls'} on hand`}
              />
              <KpiBox
                label="Needs Refill"
                value={`${balls.needsRefillCount}`}
                sub={`Target ${balls.targetPerPlayer} / player`}
                highlight={balls.needsRefillCount > 0}
              />
              <KpiBox label="Distributed" value={`${balls.totalDistributed}`} sub="total balls" />
              <KpiBox label="Used" value={`${balls.totalUsed}`} sub="total balls" />
              {balls.startingStock !== null && balls.reserveLeft !== null && (
                <KpiBox
                  label="Captain Reserve"
                  value={`${balls.reserveLeft} / ${balls.startingStock}`}
                  sub="left to issue"
                />
              )}
            </div>

            <div className="rounded-lg border border-stone-300 bg-white overflow-hidden">
              <table className="w-full border-collapse text-left print-match-day-table">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-300 text-stone-600">
                    <th className="font-bold text-center w-12">Rank</th>
                    <th className="font-bold">Name</th>
                    {showMatchCol && (
                      <th className="font-bold text-center whitespace-nowrap">
                        {isMultiWeek ? 'Playing' : 'Match'}
                      </th>
                    )}
                    <th className="font-bold text-center whitespace-nowrap">Dist.</th>
                    <th className="font-bold text-center whitespace-nowrap">Used</th>
                    <th className="font-bold text-center whitespace-nowrap">On Hand</th>
                    <th className="font-bold text-right whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {balls.sections.map((section) => (
                    <Fragment key={section.label}>
                      <tr
                        className={`border-y border-stone-200 ${getSectionHeaderClasses(section.group)}`}
                      >
                        <td
                          colSpan={showMatchCol ? 7 : 6}
                          className="font-bold uppercase tracking-wide text-[9px]"
                        >
                          {section.label}
                        </td>
                      </tr>
                      {section.rows.map((row) => (
                        <tr key={row.id} className="border-b border-stone-100 last:border-b-0">
                          <td className="text-center font-semibold text-stone-600 tabular-nums">
                            {row.rank || '—'}
                          </td>
                          <td className="font-medium text-stone-900 whitespace-nowrap">
                            {row.name}
                          </td>
                          {showMatchCol && (
                            <td className="text-center">
                              {isMultiWeek ? (
                                row.matchAssignments.length > 0 ? (
                                  <span className="inline-flex flex-wrap items-center justify-center gap-1">
                                    {row.matchAssignments.map((assignment, idx) => (
                                      <span
                                        key={`${row.id}-${assignment.dateLabel}-${idx}`}
                                        className={`inline-block rounded px-1.5 py-0 text-[8.5px] font-bold whitespace-nowrap ${getLinePillClasses(
                                          assignment.lineNumber,
                                          assignment.isTentative
                                        )}`}
                                      >
                                        {assignment.dateLabel}{' '}
                                        {assignment.label.replace(/\bline\s*/i, 'L')}
                                      </span>
                                    ))}
                                  </span>
                                ) : (
                                  <span className="text-stone-300">—</span>
                                )
                              ) : row.matchAssignment ? (
                                <span
                                  className={`inline-block rounded px-1.5 py-0 text-[8.5px] font-bold whitespace-nowrap ${getLinePillClasses(
                                    row.matchAssignment.lineNumber,
                                    row.matchAssignment.isTentative
                                  )}`}
                                >
                                  {row.matchAssignment.label}
                                </span>
                              ) : (
                                <span className="text-stone-300">—</span>
                              )}
                            </td>
                          )}
                          <td className="text-center text-stone-700 tabular-nums">
                            {row.distributed}
                          </td>
                          <td className="text-center text-stone-700 tabular-nums">{row.used}</td>
                          <td className="text-center font-bold text-stone-900 tabular-nums">
                            {row.onHand}
                          </td>
                          <td className="text-right whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0 text-[8.5px] font-semibold whitespace-nowrap ${getBallBadgeClasses(
                                row.status
                              )}`}
                            >
                              {row.status === 'stocked' ? (
                                <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />
                              ) : row.status === 'low' ? (
                                <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                              ) : row.status === 'out' ? (
                                <XCircle className="h-2.5 w-2.5 shrink-0" />
                              ) : (
                                <CircleDashed className="h-2.5 w-2.5 shrink-0" />
                              )}
                              <span>{row.statusLabel}</span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-stone-50 border-t border-stone-300 font-bold text-stone-900 tabular-nums">
                    <td className="text-center">—</td>
                    <td>
                      Total ({balls.totalPlayers}{' '}
                      {balls.totalPlayers === 1 ? 'player' : 'players'})
                    </td>
                    {showMatchCol && <td />}
                    <td className="text-center">{balls.totalDistributed}</td>
                    <td className="text-center">{balls.totalUsed}</td>
                    <td className="text-center">{balls.totalOnHand}</td>
                    <td className="text-right text-stone-600 font-semibold">
                      {balls.holdingCount} holding
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {balls.recentLog.length > 0 && (
              <div className="space-y-1 pt-1 break-inside-avoid">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[10px] font-extrabold uppercase tracking-wider text-stone-900">
                    Recent Ball Activity ({balls.totalLogCount})
                  </h3>
                  <span className="text-[9px] text-stone-500">
                    {balls.totalLogCount > balls.recentLog.length
                      ? `Latest ${balls.recentLog.length} of ${balls.totalLogCount}`
                      : 'Newest first'}
                  </span>
                </div>
                <div className="rounded-lg border border-stone-300 bg-white overflow-hidden">
                  <table className="w-full border-collapse text-left print-match-day-table">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 text-stone-600">
                        <th className="font-bold whitespace-nowrap">Date</th>
                        <th className="font-bold whitespace-nowrap">Player</th>
                        <th className="font-bold whitespace-nowrap">Action</th>
                        <th className="font-bold text-center whitespace-nowrap">Qty</th>
                        <th className="font-bold">Match / Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {balls.recentLog.map((entry) => (
                        <tr key={entry.id} className="border-b border-stone-100 last:border-b-0">
                          <td className="text-stone-600 tabular-nums whitespace-nowrap">
                            {entry.date || '—'}
                          </td>
                          <td className="font-medium text-stone-900 whitespace-nowrap">
                            {entry.playerName || '—'}
                          </td>
                          <td className="whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full border px-1.5 py-0 text-[8.5px] font-semibold ${getActionBadgeClasses(
                                entry.action
                              )}`}
                            >
                              {entry.actionLabel}
                            </span>
                          </td>
                          <td className="text-center font-semibold text-stone-900 tabular-nums">
                            {entry.qty}
                          </td>
                          <td className="text-stone-600">{entry.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function MatchLineupCard({
  matchData,
  limitLabel,
  hasBallsData,
}: {
  matchData: MatchDaySingleMatchData;
  limitLabel: string;
  hasBallsData: boolean;
}) {
  const { match } = matchData;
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
        {hasAnyAssigned ? (
          <div className="space-y-1.5">
            {matchData.lines.length > 0 && (
              <>
                <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-stone-500 px-1">
                  <span>Assigned Lineup (≤ {limitLabel})</span>
                  <span>{hasBallsData ? 'Rating · Court Balls' : 'Rating'}</span>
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
                              {hasBallsData && <BallCountPill balls={line.women[0].balls} />}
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
                              {hasBallsData && <BallCountPill balls={line.men[0].balls} />}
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
                        {hasBallsData && line.courtBallsOnHand !== null && (
                          <span className="rounded-full bg-white border border-stone-300 px-1.5 py-0 text-[9px] font-bold text-stone-700 whitespace-nowrap">
                            {line.courtBallsOnHand}{' '}
                            {line.courtBallsOnHand === 1 ? 'ball' : 'balls'}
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
                {hasBallsData && <BallCountPill balls={entry.balls} />}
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
                  hasBallsData={hasBallsData}
                />
                <AvailableListCard
                  title={`Available Men (${matchData.availableMen.length})`}
                  headerClass="bg-sky-50 text-sky-900"
                  players={matchData.availableMen}
                  hasBallsData={hasBallsData}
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
                {subsList
                  .map((entry) => formatRosterSummaryItem(entry, hasBallsData))
                  .join(', ')}
              </p>
            )}
            {matchData.questionablePlayers.length > 0 && (
              <p>
                <span className="font-bold text-amber-800">Questionable (?):</span>{' '}
                {matchData.questionablePlayers
                  .map((entry) => formatRosterSummaryItem(entry, hasBallsData))
                  .join(', ')}
              </p>
            )}
            {matchData.unavailablePlayers.length > 0 && (
              <p>
                <span className="font-bold text-red-700">Unavailable (X):</span>{' '}
                {matchData.unavailablePlayers
                  .map((entry) => formatRosterSummaryItem(entry, hasBallsData))
                  .join(', ')}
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
  hasBallsData,
}: {
  title: string;
  headerClass: string;
  players: MatchDayPlayerWithBalls[];
  hasBallsData: boolean;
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
              className="px-2 py-1 flex items-center justify-between gap-1.5"
            >
              <span className="truncate">
                <span className="text-stone-400 font-semibold tabular-nums mr-1">
                  {entry.player.rank || '—'}
                </span>
                <span className="text-stone-800">{entry.player.name}</span>
              </span>
              {hasBallsData && <BallCountPill balls={entry.balls} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function KpiBox({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-md border px-2 py-1.5 ${
        highlight ? 'border-amber-200 bg-amber-50/70' : 'border-stone-200 bg-white'
      }`}
    >
      <p
        className={`text-[8px] font-bold uppercase tracking-wide ${
          highlight ? 'text-amber-800' : 'text-stone-500'
        }`}
      >
        {label}
      </p>
      <p
        className={`text-sm font-extrabold leading-tight mt-0.5 ${
          highlight ? 'text-amber-900' : 'text-stone-900'
        }`}
      >
        {value}
      </p>
      <p className="text-[8.5px] text-stone-500">{sub}</p>
    </div>
  );
}
