import { Fragment } from 'react';
import { CircleDot } from 'lucide-react';
import type {
  MatchColumn,
  ParsedSchedule,
  PlayerGroup,
  PlayerRow,
} from '../types/schedule';
import { getAssignedLineNumber, getMatchAvailabilitySummary } from '../lib/sheetParser';
import { formatRating } from '../lib/mixedDoubles';
import {
  buildMatchDayExportData,
  type MatchDayExportData,
  type MatchDayLayout,
  type MatchDayPlayerWithBalls,
  type MatchDaySingleMatchData,
} from '../lib/matchDayExport';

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
  const { balls } = data;
  const limitLabel = formatRating(data.maxCombinedRating);
  const isMultiWeek = data.matches.length > 1;

  return (
    <div className="space-y-3 text-stone-900">
      {/* Selected Weeks Grid Matrix */}
      {(layout === 'grid' || layout === 'both') && (
        <SelectedWeeksGridTable data={data} />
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

function SelectedWeeksGridTable({ data }: { data: MatchDayExportData }) {
  const women = data.players.filter((p) => p.group === 'women');
  const men = data.players.filter((p) => p.group === 'men');
  const other = data.players.filter((p) => p.group === 'other');

  const sections: { group: PlayerGroup; label: string; headerClass: string; players: PlayerRow[] }[] = [
    { group: 'women', label: `Women (${women.length})`, headerClass: 'bg-rose-50 text-rose-900', players: women },
    { group: 'men', label: `Men (${men.length})`, headerClass: 'bg-sky-50 text-sky-900', players: men },
  ];
  if (other.length > 0) {
    sections.push({
      group: 'other',
      label: `Roster (${other.length})`,
      headerClass: 'bg-stone-100 text-stone-800',
      players: other,
    });
  }

  return (
    <section data-testid="print-selected-weeks-grid" className="space-y-1.5 break-inside-avoid">
      <div className="rounded-lg border border-stone-300 bg-white overflow-hidden">
        <table className="w-full border-collapse text-left print-schedule-table">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200">
              <th className="w-10 text-center font-bold text-stone-500 border-r border-stone-200">
                Rank
              </th>
              <th className="font-bold text-stone-700 border-r border-stone-200">
                Name
              </th>
              <th
                title="Total allotted games for the season"
                className="w-12 text-center font-bold text-stone-600 border-r-2 border-stone-300"
              >
                Games
              </th>
              {data.matches.map(({ match }) => (
                <th
                  key={match.colIndex}
                  className={`text-center font-bold tabular-nums border-r border-stone-200 last:border-r-0 ${
                    match.changedFields.includes('Date')
                      ? 'bg-[#fef08a] text-amber-950'
                      : match.isNext
                        ? 'bg-[#fff3ef] text-[#b83b24]'
                        : 'text-stone-900'
                  }`}
                >
                  <div>{match.weekdayLabel ? `${match.weekdayLabel}, ${match.dateLabel}` : match.dateLabel}</div>
                </th>
              ))}
            </tr>
            <tr className="border-b border-stone-100 bg-white">
              <th colSpan={3} className="text-right font-semibold text-stone-400 border-r-2 border-stone-300">
                Time
              </th>
              {data.matches.map(({ match }) => (
                <td
                  key={match.colIndex}
                  className={`text-center tabular-nums border-r border-stone-100 last:border-r-0 ${
                    match.changedFields.includes('Time') ? 'bg-[#fef08a] text-amber-950 font-semibold' : 'text-stone-700'
                  }`}
                >
                  <div>{match.isBye ? 'BYE' : match.time || '—'}</div>
                  {!match.isBye && match.venueType === 'home' && (
                    <div className="text-[7.5px] font-bold uppercase text-emerald-700">Home · Our Balls</div>
                  )}
                  {!match.isBye && match.venueType === 'away' && (
                    <div className="text-[7.5px] font-bold uppercase text-slate-600">Away · Opp Balls</div>
                  )}
                </td>
              ))}
            </tr>
            <tr className="border-b border-stone-100 bg-white">
              <th colSpan={3} className="text-right font-semibold text-stone-400 border-r-2 border-stone-300">
                Vs Team
              </th>
              {data.matches.map(({ match }) => (
                <td
                  key={match.colIndex}
                  className={`text-center border-r border-stone-100 last:border-r-0 ${
                    match.changedFields.includes('Opponent')
                      ? 'bg-[#fef08a] text-amber-950 font-semibold'
                      : match.isBye
                        ? 'text-stone-400'
                        : 'text-stone-900 font-medium'
                  }`}
                >
                  {match.isBye ? 'BYE' : match.vsTeam || '—'}
                </td>
              ))}
            </tr>
            <tr className="border-b border-stone-200 bg-[#e6f3f8]/70">
              <th colSpan={3} className="text-right font-semibold text-sky-900 border-r-2 border-stone-300">
                Location
              </th>
              {data.matches.map(({ match }) => (
                <td
                  key={match.colIndex}
                  className={`text-center border-r border-sky-200/50 last:border-r-0 ${
                    match.changedFields.includes('Location')
                      ? 'bg-[#fef08a] text-amber-950 font-semibold'
                      : 'text-sky-950'
                  }`}
                >
                  {match.location || '—'}
                </td>
              ))}
            </tr>
          </thead>
          <tbody>
            {sections.map((section) => (
              <Fragment key={section.label}>
                <tr className={`border-y border-stone-200 ${section.headerClass}`}>
                  <td colSpan={3} className="font-bold uppercase tracking-wide border-r-2 border-stone-300">
                    {section.label}
                  </td>
                  {data.matches.map(({ match }) => {
                    const summary = getMatchAvailabilitySummary(data.players, match.colIndex);
                    const countText =
                      section.group === 'women'
                        ? `${summary.womenAvailable}/${summary.womenTotal}`
                        : section.group === 'men'
                          ? `${summary.menAvailable}/${summary.menTotal}`
                          : '';
                    return (
                      <td key={match.colIndex} className="text-center font-semibold tabular-nums border-r border-black/5 last:border-r-0">
                        {countText}
                      </td>
                    );
                  })}
                </tr>
                {section.players.map((player) => (
                  <tr key={player.id} className="border-b border-stone-100 last:border-b-0">
                    <td className="text-center font-semibold text-stone-600 tabular-nums border-r border-stone-200">
                      {player.rank || '—'}
                    </td>
                    <td className="font-medium text-stone-900 border-r border-stone-200 whitespace-nowrap">
                      {player.name}
                    </td>
                    <td className="text-center font-bold text-stone-700 tabular-nums border-r-2 border-stone-300">
                      {player.scheduledMatches}
                    </td>
                    {data.matches.map(({ match, ballPlan }) => {
                      const cell = player.cells[match.colIndex];
                      const isBallProvider =
                        match.venueType === 'home' &&
                        Boolean(ballPlan.providersByPlayerId[player.id]);
                      return (
                        <td
                          key={match.colIndex}
                          className={`text-center border-r border-stone-100 last:border-r-0 ${
                            cell?.isScheduleChange
                              ? 'bg-[#fef08a]'
                              : match.isTentativeMatch
                                ? 'bg-gray-100'
                                : ''
                          }`}
                        >
                          {!cell || (cell.status === 'available' && !cell.label) ? null : cell.status === 'unavailable' ? (
                            <span className="inline-block rounded bg-red-50 text-red-700 px-1 py-0 text-[8.5px] font-bold">
                              X
                            </span>
                          ) : cell.status === 'tentative' ? (
                            <span className="inline-block rounded bg-amber-50 border border-amber-200 text-amber-800 px-1 py-0 text-[8.5px] font-bold">
                              ?
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 justify-center whitespace-nowrap">
                              <span
                                className={`inline-block rounded px-1 py-0 text-[8.5px] font-semibold ${getLinePillClasses(
                                  getAssignedLineNumber(cell.label),
                                  Boolean(cell.isTentativeLineup)
                                )}`}
                              >
                                {cell.label}
                              </span>
                              {isBallProvider && (
                                <span className="inline-flex items-center rounded bg-lime-100 border border-lime-400 text-lime-900 px-0.5 py-0 text-[7px] font-bold">
                                  Balls
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[8.5px] text-stone-600 px-0.5">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block rounded bg-red-50 text-red-700 px-1 font-bold">X</span>
          <span>Not available</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block rounded bg-amber-50 border border-amber-200 text-amber-800 px-1 font-bold">?</span>
          <span>Questionable</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block rounded bg-lime-100 border border-lime-400 text-lime-900 px-1 font-bold">Balls</span>
          <span>Use balls (Home)</span>
        </span>
      </div>
    </section>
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
