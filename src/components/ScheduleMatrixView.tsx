import { Fragment } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { AvailabilityCell, MatchColumn, ParsedSchedule, PlayerRow } from '../types/schedule';
import { getMatchAvailabilitySummary } from '../lib/sheetParser';
import {
  analyzeMatchPairings,
  formatRating,
  inferMaxCombinedRating,
} from '../lib/mixedDoubles';

interface ScheduleMatrixViewProps {
  schedule: ParsedSchedule;
  highlightedPlayerId: string;
  onSelectMatch: (match: MatchColumn) => void;
}

function renderMatrixCell(cell: AvailabilityCell | undefined) {
  if (!cell || (cell.status === 'available' && !cell.label)) {
    return (
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-stone-200" aria-label="Available" />
    );
  }

  if (cell.status === 'unavailable') {
    return (
      <span
        className="inline-flex items-center justify-center rounded-md bg-red-50 text-red-700 border border-red-200/80 px-2 py-0.5 text-xs font-bold max-w-[110px] truncate"
        title={cell.rawValue}
      >
        {cell.label}
      </span>
    );
  }

  if (cell.status === 'tentative') {
    return (
      <span
        className="inline-flex items-center justify-center rounded-md bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 text-xs font-bold max-w-[110px] truncate"
        title={cell.rawValue}
      >
        {cell.label}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center justify-center rounded-md bg-emerald-600 text-white px-2 py-0.5 text-[11px] font-bold max-w-[110px] truncate shadow-2xs"
      title={cell.rawValue}
    >
      {cell.label}
    </span>
  );
}

export function ScheduleMatrixView({
  schedule,
  highlightedPlayerId,
  onSelectMatch,
}: ScheduleMatrixViewProps) {
  const women = schedule.players.filter((p) => p.group === 'women');
  const men = schedule.players.filter((p) => p.group === 'men');
  const other = schedule.players.filter((p) => p.group === 'other');

  const sections: { label: string; badgeClass: string; rowTint: string; players: PlayerRow[] }[] = [
    {
      label: `Women (${women.length})`,
      badgeClass: 'bg-[#f2dbdb]/80 text-rose-950 border-rose-200/80',
      rowTint: 'bg-rose-50/20',
      players: women,
    },
    {
      label: `Men (${men.length})`,
      badgeClass: 'bg-[#dceef5] text-sky-950 border-sky-200/80',
      rowTint: 'bg-sky-50/20',
      players: men,
    },
  ];
  if (other.length > 0) {
    sections.push({
      label: `Roster (${other.length})`,
      badgeClass: 'bg-stone-100 text-stone-800 border-stone-200',
      rowTint: 'bg-white',
      players: other,
    });
  }

  const hasAnyOppPhone = schedule.matches.some((m) => Boolean(m.oppCaptainPhone));
  const maxCombined = inferMaxCombinedRating(schedule.title);
  const limitLabel = formatRating(maxCombined);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
        <div className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-stone-400" />
          <span>Click any date column to view match details, tap-to-call opponent info, or download a calendar invite (.ics).</span>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200/90 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto matrix-scroll">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              {/* Row 1: Date */}
              <tr className="bg-stone-50 border-b border-stone-200">
                <th
                  scope="col"
                  className="sticky left-0 z-20 bg-stone-50 px-3 py-2.5 font-bold text-stone-500 uppercase tracking-wide w-14 border-r border-stone-200"
                >
                  Rank
                </th>
                <th
                  scope="col"
                  className="sticky left-14 z-20 bg-stone-50 px-3 py-2.5 font-bold text-stone-700 min-w-[180px] border-r border-stone-200 sticky-col-shadow"
                >
                  Waiver / Player
                </th>
                {schedule.matches.map((match) => (
                  <th
                    key={match.colIndex}
                    scope="col"
                    className={`min-w-[106px] px-2 py-2 text-center border-r border-stone-200/80 last:border-r-0 transition ${
                      match.changedFields.includes('Date')
                        ? 'bg-[#fef08a] text-amber-950'
                        : match.isNext
                          ? 'bg-[#fff3ef] text-[#b83b24]'
                          : 'bg-stone-50 text-stone-900'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectMatch(match)}
                      className="w-full flex flex-col items-center gap-0.5 rounded-lg py-0.5 hover:bg-black/5 transition cursor-pointer"
                      title={`View match details for ${match.dateLabel}`}
                    >
                      <span className="flex items-center gap-1 font-extrabold text-[13px] tabular-nums">
                        {match.hasScheduleChange && (
                          <AlertTriangle className="h-3 w-3 text-amber-600 shrink-0" />
                        )}
                        <span>{match.dateLabel}</span>
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide opacity-70">
                        {match.isNext ? 'Next Match' : match.weekdayLabel || 'Match'}
                      </span>
                    </button>
                  </th>
                ))}
              </tr>

              {/* Row 2: Time */}
              <tr className="border-b border-stone-200/80 bg-white">
                <th
                  colSpan={2}
                  scope="row"
                  className="sticky left-0 z-20 bg-white px-3 py-1.5 text-right font-semibold text-stone-400 uppercase tracking-wide text-[11px] border-r border-stone-200 sticky-col-shadow"
                >
                  Time
                </th>
                {schedule.matches.map((match) => (
                  <td
                    key={match.colIndex}
                    onClick={() => onSelectMatch(match)}
                    className={`px-2 py-1.5 text-center tabular-nums border-r border-stone-100 last:border-r-0 cursor-pointer hover:brightness-95 ${
                      match.changedFields.includes('Time')
                        ? 'bg-[#fef08a] text-amber-950 font-bold'
                        : 'text-stone-700 font-medium'
                    }`}
                  >
                    {match.time || <span className="text-stone-300">—</span>}
                  </td>
                ))}
              </tr>

              {/* Row 3: Vs Team */}
              <tr className="border-b border-stone-200/80 bg-white">
                <th
                  colSpan={2}
                  scope="row"
                  className="sticky left-0 z-20 bg-white px-3 py-1.5 text-right font-semibold text-stone-400 uppercase tracking-wide text-[11px] border-r border-stone-200 sticky-col-shadow"
                >
                  Vs Team
                </th>
                {schedule.matches.map((match) => (
                  <td
                    key={match.colIndex}
                    onClick={() => onSelectMatch(match)}
                    title={match.vsTeam || 'TBD'}
                    className={`px-2 py-1.5 text-center border-r border-stone-100 last:border-r-0 cursor-pointer hover:brightness-95 ${
                      match.changedFields.includes('Opponent')
                        ? 'bg-[#fef08a] text-amber-950 font-bold'
                        : match.isBye
                          ? 'bg-stone-100 text-stone-500 font-semibold'
                          : 'text-stone-800 font-semibold'
                    }`}
                  >
                    <div className="max-w-[116px] mx-auto truncate">
                      {match.vsTeam || <span className="text-stone-300 font-normal">TBD</span>}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Row 4: Location (matching the sheet's light blue location bar) */}
              <tr className="border-b-2 border-stone-300/80 bg-[#e6f3f8]/70">
                <th
                  colSpan={2}
                  scope="row"
                  className="sticky left-0 z-20 bg-[#e6f3f8] px-3 py-1.5 text-right font-bold text-sky-900 uppercase tracking-wide text-[11px] border-r border-stone-200 sticky-col-shadow"
                >
                  Location
                </th>
                {schedule.matches.map((match) => (
                  <td
                    key={match.colIndex}
                    onClick={() => onSelectMatch(match)}
                    title={match.location || 'TBD'}
                    className={`px-2 py-1.5 text-center border-r border-sky-200/60 last:border-r-0 cursor-pointer hover:brightness-95 ${
                      match.changedFields.includes('Location')
                        ? 'bg-[#fef08a] text-amber-950 font-bold'
                        : 'text-sky-950 font-medium'
                    }`}
                  >
                    <div className="max-w-[116px] mx-auto truncate">
                      {match.location || <span className="text-sky-900/30">—</span>}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Optional Row 5: Opponent Captain Phone (shown when populated) */}
              {hasAnyOppPhone && (
                <tr className="border-b border-stone-200 bg-stone-50/70">
                  <th
                    colSpan={2}
                    scope="row"
                    className="sticky left-0 z-20 bg-stone-50 px-3 py-1.5 text-right font-semibold text-stone-400 uppercase tracking-wide text-[10px] border-r border-stone-200 sticky-col-shadow"
                  >
                    Opp. Cpt #
                  </th>
                  {schedule.matches.map((match) => (
                    <td
                      key={match.colIndex}
                      className={`px-2 py-1.5 text-center tabular-nums text-[11px] border-r border-stone-100 last:border-r-0 ${
                        match.changedFields.includes('Opp. Captain Phone')
                          ? 'bg-[#fef08a] text-amber-950 font-bold'
                          : 'text-stone-600'
                      }`}
                    >
                      {match.oppCaptainPhone ? (
                        <a
                          href={`tel:${match.oppCaptainPhone.replace(/[^\d+]/g, '')}`}
                          className="hover:text-[#c84b31] hover:underline"
                        >
                          {match.oppCaptainPhone}
                        </a>
                      ) : (
                        <span className="text-stone-300">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              )}

              {/* Row 6: 3-Line Mixed Doubles Legality Summary (<= 7.0) */}
              <tr className="border-b border-stone-200 bg-stone-50/90">
                <th
                  colSpan={2}
                  scope="row"
                  className="sticky left-0 z-20 bg-stone-50 px-3 py-1.5 text-right font-bold text-stone-500 uppercase tracking-wide text-[10px] border-r border-stone-200 sticky-col-shadow"
                  title={`3 mixed doubles courts (1W + 1M, combined NTRP ≤ ${limitLabel})`}
                >
                  {limitLabel} Lines
                </th>
                {schedule.matches.map((match) => {
                  if (match.isBye) {
                    return (
                      <td
                        key={match.colIndex}
                        className="px-2 py-1.5 text-center text-[11px] text-stone-400 border-r border-stone-100 last:border-r-0"
                      >
                        BYE
                      </td>
                    );
                  }
                  const analysis = analyzeMatchPairings(
                    schedule.players,
                    match.colIndex,
                    maxCombined
                  );
                  const isBad = analysis.hasAssignedLineup
                    ? analysis.assignedHasErrors
                    : !analysis.canFieldFullMatch;
                  const label = analysis.hasAssignedLineup
                    ? analysis.assignedHasErrors
                      ? 'Check'
                      : `${analysis.assignedValidCount}/${analysis.requiredLines} set`
                    : `${Math.min(analysis.maxLegalLines, analysis.requiredLines)}/${analysis.requiredLines}`;

                  return (
                    <td
                      key={match.colIndex}
                      onClick={() => onSelectMatch(match)}
                      title={
                        analysis.shortfallReason ||
                        `Click to view 3-line ≤ ${limitLabel} mixed doubles pairings`
                      }
                      className="px-2 py-1.5 text-center border-r border-stone-100 last:border-r-0 cursor-pointer hover:bg-stone-100/80"
                    >
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          isBad
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {isBad && <AlertTriangle className="h-2.5 w-2.5 shrink-0" />}
                        <span>{label}</span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {sections.map((section) => (
                <Fragment key={section.label}>
                  {/* Group Divider Row */}
                  <tr className={`border-y ${section.badgeClass}`}>
                    <td
                      colSpan={2}
                      className={`sticky left-0 z-10 px-3 py-1.5 font-extrabold uppercase tracking-wider text-[11px] border-r border-stone-200/70 sticky-col-shadow ${section.badgeClass}`}
                    >
                      {section.label}
                    </td>
                    {schedule.matches.map((match) => {
                      const summary = getMatchAvailabilitySummary(schedule.players, match.colIndex);
                      const isWomen = section.label.startsWith('Women');
                      const isMen = section.label.startsWith('Men');
                      const countText = isWomen
                        ? `${summary.womenAvailable}/${summary.womenTotal}`
                        : isMen
                          ? `${summary.menAvailable}/${summary.menTotal}`
                          : '';
                      return (
                        <td
                          key={match.colIndex}
                          className="px-2 py-1 text-center text-[10px] font-bold tabular-nums opacity-75 border-r border-black/5 last:border-r-0"
                        >
                          {countText}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Player Rows */}
                  {section.players.map((player) => {
                    const isHighlighted = player.id === highlightedPlayerId;
                    const stickyBg = isHighlighted ? 'bg-[#fff4f0]' : 'bg-white';

                    return (
                      <tr
                        key={player.id}
                        className={`border-b border-stone-100 transition ${
                          isHighlighted ? 'bg-[#fff4f0]' : `hover:bg-stone-50/90 ${section.rowTint}`
                        }`}
                      >
                        <td
                          className={`sticky left-0 z-10 ${stickyBg} px-3 py-2.5 text-center font-bold text-stone-700 tabular-nums border-r border-stone-200/80`}
                        >
                          {player.rank || '—'}
                        </td>
                        <td
                          className={`sticky left-14 z-10 ${stickyBg} px-3 py-2.5 border-r border-stone-200 sticky-col-shadow`}
                        >
                          <div className="flex items-center gap-2">
                            {player.waiverStatus === 'signed' ? (
                              <CheckCircle2
                                className="h-4 w-4 text-emerald-600 shrink-0"
                                aria-label="Waiver signed"
                              />
                            ) : player.waiverStatus === 'missing' ? (
                              <XCircle
                                className="h-4 w-4 text-red-500 shrink-0"
                                aria-label="Waiver pending"
                              />
                            ) : (
                              <span className="h-4 w-4 inline-block shrink-0" />
                            )}
                            <span
                              className={`truncate ${
                                isHighlighted
                                  ? 'font-extrabold text-[#b83b24]'
                                  : 'font-semibold text-stone-800'
                              }`}
                            >
                              {player.name}
                            </span>
                          </div>
                        </td>
                        {schedule.matches.map((match) => {
                          const cell = player.cells[match.colIndex];
                          const isCellYellow = Boolean(cell?.isScheduleChange);
                          const isCellGreen = Boolean(cell?.isLineupHighlight);
                          return (
                            <td
                              key={match.colIndex}
                              className={`px-2 py-2 text-center border-r border-stone-100 last:border-r-0 ${
                                isCellYellow
                                  ? 'bg-[#fef08a] ring-1 ring-inset ring-amber-400/70'
                                  : isCellGreen
                                    ? 'bg-emerald-50/90'
                                    : match.isNext && !isHighlighted
                                      ? 'bg-[#fff8f6]/60'
                                      : ''
                              }`}
                              title={
                                isCellYellow
                                  ? `${cell?.rawValue || 'Schedule change'} (Yellow highlight)`
                                  : cell?.rawValue || 'Available'
                              }
                            >
                              {renderMatrixCell(cell)}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="rounded-xl bg-white border border-stone-200/80 px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-stone-600">
        <span className="font-bold uppercase tracking-wide text-stone-400">Legend</span>
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>Waiver signed</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <XCircle className="h-3.5 w-3.5 text-red-500" />
          <span>Waiver pending</span>
        </span>
        {schedule.legend.map((item, idx) => (
          <span key={idx} className="inline-flex items-center gap-1.5">
            {item.isYellow && (
              <span className="inline-block h-3 w-3 rounded-sm bg-[#fef08a] border border-amber-400" />
            )}
            <span>{item.text}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
