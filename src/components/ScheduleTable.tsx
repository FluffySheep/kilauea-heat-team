import { Fragment } from 'react';
import { CheckCircle2, CircleDot, Clock } from 'lucide-react';
import type {
  AvailabilityCell,
  MatchColumn,
  MatchConfirmationSummary,
  ParsedSchedule,
  PlayerRow,
  SeasonHalf,
} from '../types/schedule';
import {
  getAssignedLineNumber,
  getMatchAvailabilitySummary,
  getMatchConfirmationSummary,
  getVisibleScheduleMatches,
} from '../lib/sheetParser';
import { computeScheduleBallPlan, getFirstName } from '../lib/ballAssignments';

interface ScheduleTableProps {
  schedule: ParsedSchedule;
  matches?: MatchColumn[];
}

function getLinePillClasses(label: string, isTentative = false): string {
  const line = getAssignedLineNumber(label);
  if (isTentative) {
    switch (line) {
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
  switch (line) {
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

function getLineCellTintClass(
  cell: AvailabilityCell | undefined,
  isTentativeMatch = false
): string {
  if (cell?.isScheduleChange) return 'bg-[#fef08a]';
  if (isTentativeMatch) return 'bg-gray-200/80';
  if (cell?.status === 'assigned') {
    switch (getAssignedLineNumber(cell.label)) {
      case 1:
        return 'bg-emerald-50/70';
      case 2:
        return 'bg-blue-50/70';
      case 3:
        return 'bg-violet-50/70';
      default:
        return cell.isLineupHighlight ? 'bg-emerald-50' : '';
    }
  }
  return cell?.isLineupHighlight ? 'bg-emerald-50' : '';
}

function renderCellContent(
  cell: AvailabilityCell | undefined,
  isBallProvider = false,
  showConfirmationIcon = false
) {
  if (!cell || (cell.status === 'available' && !cell.label)) {
    return null;
  }
  if (cell.status === 'unavailable') {
    return (
      <span
        title="Not available"
        className="inline-block rounded bg-red-50 text-red-700 px-1.5 py-0.5 text-xs font-bold print:px-1 print:py-0 print:text-[8.5px]"
      >
        {cell.label}
      </span>
    );
  }
  if (cell.status === 'tentative') {
    return (
      <span
        title="Questionable / Tentative"
        className="inline-block rounded bg-amber-50 border border-amber-200 text-amber-800 px-1.5 py-0.5 text-xs font-bold print:px-1 print:py-0 print:text-[8.5px]"
      >
        {cell.label}
      </span>
    );
  }
  const pill = (
    <span
      title={cell.isTentativeLineup ? 'Tentative lineup' : undefined}
      className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold print:px-1 print:py-0 print:text-[8.5px] print:whitespace-nowrap ${getLinePillClasses(cell.label, cell.isTentativeLineup)}`}
    >
      {cell.label}
    </span>
  );
  const pillWithConfirmation =
    cell.status === 'assigned' && (showConfirmationIcon || cell.isConfirmed) ? (
      <span className="inline-flex items-center gap-1 print:gap-0.5">
        {pill}
        {cell.isConfirmed ? (
          <span
            title="Confirmed playing"
            className="inline-flex items-center text-emerald-600"
          >
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 print:h-2.5 print:w-2.5"
              aria-hidden="true"
            />
          </span>
        ) : (
          <span
            title="Pending confirmation"
            className="inline-flex items-center text-amber-500 print:hidden"
          >
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </span>
        )}
      </span>
    ) : (
      pill
    );

  if (cell.status === 'assigned' && isBallProvider) {
    return (
      <span className="inline-flex flex-col items-center gap-0.5 print:gap-0">
        {pillWithConfirmation}
        <span
          title="Use your balls (Home game)"
          className="inline-flex items-center gap-0.5 rounded bg-lime-100 border border-lime-400 text-lime-900 px-1 py-0 text-[9px] font-bold leading-tight whitespace-nowrap print:px-1 print:py-0 print:text-[7.5px]"
        >
          <CircleDot className="h-2.5 w-2.5 shrink-0 print:h-2 print:w-2" />
          <span>Ball</span>
        </span>
      </span>
    );
  }
  return pillWithConfirmation;
}

export function ScheduleTable({ schedule, matches: propMatches }: ScheduleTableProps) {
  const women = schedule.players.filter((p) => p.group === 'women');
  const men = schedule.players.filter((p) => p.group === 'men');
  const other = schedule.players.filter((p) => p.group === 'other');

  const sections: { label: string; headerClass: string; players: PlayerRow[] }[] = [
    { label: `Women (${women.length})`, headerClass: 'bg-rose-50 text-rose-900', players: women },
    { label: `Men (${men.length})`, headerClass: 'bg-sky-50 text-sky-900', players: men },
  ];
  if (other.length > 0) {
    sections.push({ label: `Roster (${other.length})`, headerClass: 'bg-stone-100 text-stone-800', players: other });
  }

  const allVisibleMatches = getVisibleScheduleMatches(schedule.matches, schedule.players);
  const matches = propMatches ?? allVisibleMatches;
  const ballPlan = computeScheduleBallPlan(schedule);
  const confByMatchCol: Record<number, MatchConfirmationSummary> = {};
  for (const match of matches) {
    confByMatchCol[match.colIndex] = getMatchConfirmationSummary(
      schedule.players,
      match.colIndex
    );
  }
  const hasAnyConfirmationIcons = matches.some((m) => {
    const conf = confByMatchCol[m.colIndex];
    return Boolean(conf && conf.totalAssigned > 0 && (m.isNext || conf.confirmedCount > 0));
  });

  const hasHalves =
    (allVisibleMatches.some((m) => m.half === 'first') &&
      allVisibleMatches.some((m) => m.half === 'second')) ||
    matches.some((m) => m.half === 'first' || m.half === 'second');
  const hasTentativeSecondHalf = allVisibleMatches.some(
    (m) => m.half === 'second' && m.isTentativeMatch
  );

  const halfGroups: { half: SeasonHalf; count: number; hasTentative: boolean }[] = [];
  for (const match of matches) {
    const prev = halfGroups[halfGroups.length - 1];
    if (prev && prev.half === match.half) {
      prev.count += 1;
      prev.hasTentative = prev.hasTentative || match.isTentativeMatch;
    } else {
      halfGroups.push({
        half: match.half,
        count: 1,
        hasTentative: match.isTentativeMatch,
      });
    }
  }

  return (
    <div className="space-y-3 print:space-y-1.5">
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden print:rounded-none print:border-stone-300">
        <div className="overflow-x-auto matrix-scroll print-table-wrap">
          <table className="w-full border-collapse text-left text-xs print-schedule-table">
            <thead>
              {hasHalves && (
                <tr>
                  <th
                    colSpan={2}
                    className="sticky left-0 z-20 bg-stone-100 border-b border-r border-stone-200 sticky-col-shadow"
                  />
                  <th
                    colSpan={3}
                    className="bg-stone-100 px-3 py-1 text-right text-[10px] font-bold uppercase tracking-wider text-stone-500 border-b border-r-2 border-stone-300"
                  >
                    Season Halves
                  </th>
                  {halfGroups.map((g, idx) =>
                    g.half === 'first' ? (
                      <th
                        key={`half-${idx}`}
                        colSpan={g.count}
                        className="px-2 py-1 text-center text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-900 border-b border-r border-stone-200 last:border-r-0"
                      >
                        1st Half
                      </th>
                    ) : g.half === 'second' ? (
                      <th
                        key={`half-${idx}`}
                        colSpan={g.count}
                        className={`px-2 py-1 text-center text-[10px] font-bold uppercase tracking-wider border-b border-r last:border-r-0 ${
                          g.hasTentative
                            ? 'bg-gray-300 text-gray-800 border-gray-300'
                            : 'bg-amber-50 text-amber-900 border-stone-200'
                        }`}
                      >
                        {g.hasTentative ? '2nd Half · Tentative' : '2nd Half'}
                      </th>
                    ) : (
                      <th
                        key={`half-${idx}`}
                        colSpan={g.count}
                        className="bg-stone-100/70 border-b border-r border-stone-200 last:border-r-0"
                      />
                    )
                  )}
                </tr>
              )}

              {/* Date */}
              <tr className="bg-stone-50 border-b border-stone-200">
                <th
                  colSpan={2}
                  className="sticky left-0 z-20 bg-stone-50 border-r border-stone-200 sticky-col-shadow"
                />
                <th
                  colSpan={3}
                  className="bg-stone-50 px-3 py-2 text-right font-semibold text-stone-500 text-[11px] border-r-2 border-stone-300"
                >
                  Date
                </th>
                {matches.map((match) => {
                  const conf = confByMatchCol[match.colIndex];
                  const showConf = conf.totalAssigned > 0 && (match.isNext || conf.confirmedCount > 0);
                  return (
                    <th
                      key={match.colIndex}
                      className={`min-w-[94px] px-2 py-2 text-center font-bold tabular-nums last:border-r-0 ${
                        match.changedFields.includes('Date')
                          ? 'bg-[#fef08a] text-amber-950 border-r border-stone-200/70'
                          : match.isNext
                            ? 'bg-[#fff3ef] text-[#b83b24] border-r border-stone-200/70'
                            : match.isTentativeMatch
                              ? 'bg-gray-200 text-gray-800 border-r border-gray-300/80'
                              : 'text-stone-900 border-r border-stone-200/70'
                      }`}
                    >
                      <div>{match.dateLabel}</div>
                      {match.isNext ? (
                        <div className="text-[10px] font-semibold uppercase tracking-wide">Next</div>
                      ) : match.isTentativeMatch ? (
                        <div className="text-[9px] font-semibold uppercase tracking-wide text-gray-600">
                          Tentative
                        </div>
                      ) : null}
                      {showConf && (
                        <div
                          title={`${conf.confirmedCount} of ${conf.totalAssigned} players confirmed`}
                          className={`mt-0.5 text-[9.5px] font-bold tabular-nums print:hidden ${
                            conf.allConfirmed ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {conf.confirmedCount}/{conf.totalAssigned} ✓
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>

              {/* Time */}
              <tr className="border-b border-stone-100 bg-white">
                <th
                  colSpan={2}
                  className="sticky left-0 z-20 bg-white border-r border-stone-200 sticky-col-shadow"
                />
                <th
                  colSpan={3}
                  className="bg-white px-3 py-1.5 text-right font-semibold text-stone-400 text-[11px] border-r-2 border-stone-300"
                >
                  Time
                </th>
                {matches.map((match) => (
                  <td
                    key={match.colIndex}
                    className={`px-2 py-1.5 text-center tabular-nums last:border-r-0 ${
                      match.changedFields.includes('Time')
                        ? 'bg-[#fef08a] text-amber-950 font-semibold border-r border-stone-100'
                        : match.isTentativeMatch
                          ? 'bg-gray-200/80 text-gray-700 border-r border-gray-300/70'
                          : 'text-stone-700 border-r border-stone-100'
                    }`}
                  >
                    {match.time || '—'}
                  </td>
                ))}
              </tr>

              {/* Vs Team */}
              <tr className="border-b border-stone-100 bg-white">
                <th
                  colSpan={2}
                  className="sticky left-0 z-20 bg-white border-r border-stone-200 sticky-col-shadow"
                />
                <th
                  colSpan={3}
                  className="bg-white px-3 py-1.5 text-right font-semibold text-stone-400 text-[11px] border-r-2 border-stone-300"
                >
                  Vs Team
                </th>
                {matches.map((match) => (
                  <td
                    key={match.colIndex}
                    title={match.vsTeam}
                    className={`px-2 py-1.5 text-center last:border-r-0 ${
                      match.changedFields.includes('Opponent')
                        ? 'bg-[#fef08a] text-amber-950 font-semibold border-r border-stone-100'
                        : match.isBye
                          ? 'text-stone-400 border-r border-stone-100'
                          : match.isTentativeMatch
                            ? 'bg-gray-200/80 text-gray-800 font-medium border-r border-gray-300/70'
                            : 'text-stone-800 font-medium border-r border-stone-100'
                    }`}
                  >
                    <div className="max-w-[108px] print:max-w-none print:whitespace-normal mx-auto truncate">
                      {match.vsTeam || '—'}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Location */}
              <tr className="border-b border-stone-200 bg-[#e6f3f8]/60">
                <th
                  colSpan={2}
                  className="sticky left-0 z-20 bg-[#e6f3f8] border-r border-stone-200 sticky-col-shadow"
                />
                <th
                  colSpan={3}
                  className="bg-[#e6f3f8] px-3 py-1.5 text-right font-semibold text-sky-900 text-[11px] border-r-2 border-stone-300"
                >
                  Location
                </th>
                {matches.map((match) => (
                  <td
                    key={match.colIndex}
                    title={match.location}
                    className={`px-2 py-1.5 text-center last:border-r-0 ${
                      match.changedFields.includes('Location')
                        ? 'bg-[#fef08a] text-amber-950 font-semibold border-r border-sky-200/50'
                        : match.isTentativeMatch
                          ? 'bg-gray-200 text-gray-800 border-r border-gray-300/80'
                          : 'text-sky-950 border-r border-sky-200/50'
                    }`}
                  >
                    <div className="max-w-[108px] print:max-w-none print:whitespace-normal mx-auto truncate">
                      {match.location || '—'}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Balls (Home vs Away) */}
              {ballPlan.hasHomeOrAway && (
                <tr className="border-b border-stone-200 bg-white">
                  <th
                    colSpan={2}
                    className="sticky left-0 z-20 bg-white border-r border-stone-200 sticky-col-shadow"
                  />
                  <th
                    colSpan={3}
                    className="bg-white px-3 py-1.5 text-right font-semibold text-stone-500 text-[11px] border-r-2 border-stone-300"
                  >
                    Balls
                  </th>
                  {matches.map((match) => {
                    const mPlan = ballPlan.byMatchCol[match.colIndex];
                    return (
                      <td
                        key={match.colIndex}
                        className={`px-1.5 py-1.5 text-center align-top last:border-r-0 ${
                          match.isTentativeMatch
                            ? 'bg-gray-200/80 border-r border-gray-300/70'
                            : 'border-r border-stone-100'
                        }`}
                      >
                        {match.isBye ? (
                          <span className="text-stone-300">—</span>
                        ) : match.venueType === 'away' ? (
                          <div
                            title="Away game — opponent provides balls (do not use our balls)"
                            className="inline-flex flex-col items-center gap-0.5"
                          >
                            <span className="rounded bg-slate-100 border border-slate-300 text-slate-700 px-1.5 py-0 text-[9.5px] font-bold whitespace-nowrap print:text-[7.5px] print:px-1">
                              Opp balls
                            </span>
                            <span className="text-[9px] text-slate-500 leading-tight whitespace-nowrap print:text-[7px]">
                              Don&apos;t use ours
                            </span>
                          </div>
                        ) : match.venueType === 'home' ? (
                          <div className="inline-flex flex-col items-center gap-0.5">
                            <span className="rounded bg-emerald-50 border border-emerald-200 text-emerald-800 px-1.5 py-0 text-[9.5px] font-bold whitespace-nowrap print:text-[7.5px] print:px-1">
                              Our balls
                            </span>
                            {ballPlan.hasBallsData && mPlan && mPlan.providers.length > 0 && (
                              <span className="text-[9px] font-semibold text-stone-700 leading-tight max-w-[104px] print:max-w-none print:text-[7px]">
                                {mPlan.providers.map((p) => getFirstName(p.playerName)).join(', ')}
                              </span>
                            )}
                            {ballPlan.hasBallsData &&
                              mPlan &&
                              mPlan.courtsNeedingBalls.length > 0 && (
                                <span className="rounded bg-amber-50 border border-amber-200 text-amber-800 px-1 py-0 text-[8.5px] font-bold leading-tight whitespace-nowrap print:text-[7px]">
                                  +{mPlan.courtsNeedingBalls.length} needed
                                </span>
                              )}
                          </div>
                        ) : (
                          <span className="text-stone-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Roster & Games Column Headers */}
              <tr className="border-t-2 border-stone-300 bg-stone-50">
                <th
                  rowSpan={2}
                  className="sticky left-0 z-20 bg-stone-100 px-1.5 py-1.5 w-[48px] min-w-[48px] max-w-[48px] print:w-auto print:max-w-none font-bold text-stone-600 text-center align-bottom border-b border-r border-stone-200"
                >
                  Rank
                </th>
                <th
                  rowSpan={2}
                  className="sticky left-[48px] z-20 bg-stone-100 px-2.5 py-1.5 w-[148px] min-w-[148px] max-w-[148px] print:w-auto print:max-w-none font-bold text-stone-700 text-left align-bottom border-b border-r border-stone-200 sticky-col-shadow"
                >
                  Name
                </th>
                <th
                  colSpan={3}
                  className="bg-stone-100 px-2 py-1 text-center text-[10px] font-bold uppercase tracking-wider text-stone-600 border-b border-r-2 border-stone-300"
                >
                  Games
                </th>
                {matches.map((match) => (
                  <th
                    key={match.colIndex}
                    rowSpan={2}
                    className={`border-b border-r last:border-r-0 ${
                      match.isTentativeMatch
                        ? 'bg-gray-200 border-gray-300/80'
                        : 'bg-stone-50 border-stone-200/70'
                    }`}
                  />
                ))}
              </tr>

              <tr className="border-b border-stone-300">
                <th
                  title="1st Half games"
                  className="w-[58px] min-w-[58px] print:w-auto bg-emerald-50 px-1.5 py-1 text-center text-[10px] font-bold text-emerald-900 whitespace-nowrap border-r border-stone-200"
                >
                  1st Half
                </th>
                <th
                  title={hasTentativeSecondHalf ? '2nd Half games (tentative)' : '2nd Half games'}
                  className={`w-[58px] min-w-[58px] print:w-auto px-1.5 py-1 text-center text-[10px] font-bold whitespace-nowrap border-r border-stone-200 ${
                    hasTentativeSecondHalf
                      ? 'bg-gray-200 text-gray-800'
                      : 'bg-amber-50 text-amber-900'
                  }`}
                >
                  2nd Half
                </th>
                <th
                  title="Total scheduled games"
                  className="w-[52px] min-w-[52px] print:w-auto bg-stone-100 px-1.5 py-1 text-center text-[10px] font-bold text-stone-800 whitespace-nowrap border-r-2 border-stone-300"
                >
                  Total
                </th>
              </tr>
            </thead>

            <tbody>
              {sections.map((section) => (
                <Fragment key={section.label}>
                  <tr className={`border-y border-stone-200/80 ${section.headerClass}`}>
                    <td
                      colSpan={2}
                      className={`sticky left-0 z-10 px-3 py-1 font-bold text-[11px] uppercase tracking-wide border-r border-stone-200 sticky-col-shadow ${section.headerClass}`}
                    >
                      {section.label}
                    </td>
                    <td className="border-r border-stone-200/80" />
                    <td className="border-r border-stone-200/80" />
                    <td className="border-r-2 border-stone-300" />
                    {matches.map((match) => {
                      const summary = getMatchAvailabilitySummary(schedule.players, match.colIndex);
                      const countText = section.label.startsWith('Women')
                        ? `${summary.womenAvailable}/${summary.womenTotal}`
                        : section.label.startsWith('Men')
                          ? `${summary.menAvailable}/${summary.menTotal}`
                          : '';
                      return (
                        <td
                          key={match.colIndex}
                          className={`px-2 py-1 text-center text-[10px] font-semibold tabular-nums border-r last:border-r-0 ${
                            match.isTentativeMatch
                              ? 'bg-gray-200/85 text-gray-700 border-gray-300/70'
                              : 'opacity-75 border-black/5'
                          }`}
                        >
                          {countText}
                        </td>
                      );
                    })}
                  </tr>

                  {section.players.map((player) => (
                    <tr key={player.id} className="border-b border-stone-100 hover:bg-stone-50/70">
                      <td className="sticky left-0 z-10 bg-white w-[48px] min-w-[48px] max-w-[48px] print:w-auto print:max-w-none px-1.5 py-2 text-center font-semibold text-stone-600 tabular-nums border-r border-stone-200/80">
                        {player.rank || '—'}
                      </td>
                      <td className="sticky left-[48px] z-10 bg-white w-[148px] min-w-[148px] max-w-[148px] print:w-auto print:max-w-none px-2.5 py-2 border-r border-stone-200 sticky-col-shadow">
                        <span className="font-medium text-stone-800 truncate block print:whitespace-nowrap">
                          {player.name}
                        </span>
                      </td>
                      <td
                        className={`w-[58px] min-w-[58px] print:w-auto bg-emerald-50/25 px-2 py-2 text-center tabular-nums font-semibold border-r border-stone-200 ${
                          player.firstHalfMatches > 0 ? 'text-stone-800' : 'text-stone-300'
                        }`}
                      >
                        {player.firstHalfMatches}
                      </td>
                      <td
                        className={`w-[58px] min-w-[58px] print:w-auto px-2 py-2 text-center tabular-nums font-semibold border-r border-stone-200 ${
                          hasTentativeSecondHalf ? 'bg-gray-100/80' : 'bg-amber-50/20'
                        } ${player.secondHalfMatches > 0 ? 'text-stone-800' : 'text-stone-300'}`}
                      >
                        {player.secondHalfMatches}
                      </td>
                      <td
                        className="w-[52px] min-w-[52px] print:w-auto bg-stone-50/80 px-2 py-2 text-center tabular-nums border-r-2 border-stone-300"
                        title={`1st Half: ${player.firstHalfMatches} · 2nd Half: ${player.secondHalfMatches} · Total: ${player.scheduledMatches}`}
                      >
                        <span
                          className={
                            player.scheduledMatches > 0
                              ? 'inline-flex items-center justify-center min-w-[24px] rounded-full bg-stone-200/80 text-stone-900 px-2 py-0.5 text-[11px] font-bold print:bg-transparent print:px-0 print:min-w-0 print:text-[9px]'
                              : 'text-stone-400 font-medium print:text-[9px]'
                          }
                        >
                          {player.scheduledMatches}
                        </span>
                      </td>
                      {matches.map((match) => {
                        const cell = player.cells[match.colIndex];
                        const isBallProvider = Boolean(
                          match.venueType === 'home' &&
                            ballPlan.byMatchCol[match.colIndex]?.providersByPlayerId[player.id]
                        );
                        const conf = confByMatchCol[match.colIndex];
                        const showConfirmationIcon = Boolean(
                          match.isNext || (conf && conf.confirmedCount > 0)
                        );
                        return (
                          <td
                            key={match.colIndex}
                            className={`px-2 py-2 text-center border-r last:border-r-0 ${
                              match.isTentativeMatch
                                ? 'border-gray-300/70'
                                : 'border-stone-100'
                            } ${getLineCellTintClass(cell, match.isTentativeMatch)}`}
                          >
                            {renderCellContent(cell, isBallProvider, showConfirmationIcon)}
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
      </div>

      {/* Compact Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs print:text-[9px] text-stone-500 print:text-stone-700 px-1">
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
            {/^line\s*#\s*[✓✔✅]\s*=/i.test(item.text.trim()) && (
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
            )}
            <span>{item.text}</span>
          </span>
        ))}
        {hasAnyConfirmationIcons && (
          <span className="inline-flex items-center gap-1.5 print:hidden">
            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
            <span>= Pending confirmation</span>
          </span>
        )}
        {ballPlan.hasHomeOrAway && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex items-center gap-0.5 rounded bg-lime-100 border border-lime-400 text-lime-900 px-1 py-0.2 text-[10px] font-bold leading-tight">
              <CircleDot className="h-2.5 w-2.5 shrink-0" />
              <span>Ball</span>
            </span>
            <span>= Use your balls (Home only; Away = opponent provides)</span>
          </span>
        )}
      </div>
    </div>
  );
}
