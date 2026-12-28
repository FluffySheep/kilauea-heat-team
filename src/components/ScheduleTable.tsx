import { Fragment } from 'react';
import type { AvailabilityCell, ParsedSchedule, PlayerRow, SeasonHalf } from '../types/schedule';
import { getAssignedLineNumber, getMatchAvailabilitySummary } from '../lib/sheetParser';

interface ScheduleTableProps {
  schedule: ParsedSchedule;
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

function getLineCellTintClass(cell: AvailabilityCell | undefined): string {
  if (cell?.isScheduleChange) return 'bg-[#fef08a]';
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

function renderCellContent(cell: AvailabilityCell | undefined) {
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
  return (
    <span
      title={cell.isTentativeLineup ? 'Tentative lineup' : undefined}
      className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold print:px-1 print:py-0 print:text-[8.5px] print:whitespace-nowrap ${getLinePillClasses(cell.label, cell.isTentativeLineup)}`}
    >
      {cell.label}
    </span>
  );
}

export function ScheduleTable({ schedule }: ScheduleTableProps) {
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

  const hasHalves =
    schedule.matches.some((m) => m.half === 'first') &&
    schedule.matches.some((m) => m.half === 'second');

  const halfGroups: { half: SeasonHalf; count: number; hasTentative: boolean }[] = [];
  for (const match of schedule.matches) {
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
                    colSpan={5}
                    className="sticky left-0 z-20 bg-stone-100/80 px-3 py-1 text-right text-[10px] font-bold uppercase tracking-wider text-stone-500 border-b border-r border-stone-200 sticky-col-shadow"
                  >
                    Season Halves
                  </th>
                  {halfGroups.map((g, idx) =>
                    g.half === 'first' ? (
                      <th
                        key={`half-${idx}`}
                        colSpan={g.count}
                        className="px-2 py-1 text-center text-[10px] font-bold uppercase tracking-wider bg-emerald-50/70 text-emerald-900 border-b border-r border-stone-200 last:border-r-0"
                      >
                        1st Half
                      </th>
                    ) : g.half === 'second' ? (
                      <th
                        key={`half-${idx}`}
                        colSpan={g.count}
                        className="px-2 py-1 text-center text-[10px] font-bold uppercase tracking-wider bg-amber-50/80 text-amber-900 border-b border-r border-stone-200 last:border-r-0"
                      >
                        {g.hasTentative ? '2nd Half · Tentative' : '2nd Half'}
                      </th>
                    ) : (
                      <th
                        key={`half-${idx}`}
                        colSpan={g.count}
                        className="bg-stone-50/60 border-b border-r border-stone-200 last:border-r-0"
                      />
                    )
                  )}
                </tr>
              )}

              {/* Date */}
              <tr className="bg-stone-50 border-b border-stone-200">
                <th className="sticky left-0 z-20 bg-stone-50 px-2 py-2 font-bold text-stone-500 w-11 text-center border-r border-stone-200">
                  Rank
                </th>
                <th className="sticky left-[44px] z-20 bg-stone-50 px-2.5 py-2 font-bold text-stone-700 w-[144px] min-w-[144px] max-w-[144px] border-r border-stone-200">
                  Name
                </th>
                <th
                  title="1st Half matches"
                  className="sticky left-[188px] z-20 bg-emerald-50/50 px-1.5 py-2 font-bold text-emerald-800 w-10 text-center border-r border-stone-200"
                >
                  1H
                </th>
                <th
                  title="2nd Half matches"
                  className="sticky left-[228px] z-20 bg-amber-50/60 px-1.5 py-2 font-bold text-amber-800 w-10 text-center border-r border-stone-200"
                >
                  2H
                </th>
                <th
                  title="Total scheduled matches"
                  className="sticky left-[268px] z-20 bg-stone-50 px-1.5 py-2 font-bold text-stone-600 w-11 text-center border-r border-stone-200 sticky-col-shadow"
                >
                  Tot
                </th>
                {schedule.matches.map((match) => (
                  <th
                    key={match.colIndex}
                    className={`min-w-[94px] px-2 py-2 text-center font-bold tabular-nums border-r border-stone-200/70 last:border-r-0 ${
                      match.changedFields.includes('Date')
                        ? 'bg-[#fef08a] text-amber-950'
                        : match.isNext
                          ? 'bg-[#fff3ef] text-[#b83b24]'
                          : 'text-stone-900'
                    }`}
                  >
                    <div>{match.dateLabel}</div>
                    {match.isNext ? (
                      <div className="text-[10px] font-semibold uppercase tracking-wide">Next</div>
                    ) : match.isTentativeMatch ? (
                      <div className="text-[9px] font-semibold uppercase tracking-wide text-amber-700">
                        Tentative
                      </div>
                    ) : null}
                  </th>
                ))}
              </tr>

              {/* Time */}
              <tr className="border-b border-stone-100 bg-white">
                <th
                  colSpan={5}
                  className="sticky left-0 z-20 bg-white px-3 py-1.5 text-right font-semibold text-stone-400 text-[11px] border-r border-stone-200 sticky-col-shadow"
                >
                  Time
                </th>
                {schedule.matches.map((match) => (
                  <td
                    key={match.colIndex}
                    className={`px-2 py-1.5 text-center tabular-nums border-r border-stone-100 last:border-r-0 ${
                      match.changedFields.includes('Time')
                        ? 'bg-[#fef08a] text-amber-950 font-semibold'
                        : 'text-stone-700'
                    }`}
                  >
                    {match.time || '—'}
                  </td>
                ))}
              </tr>

              {/* Vs Team */}
              <tr className="border-b border-stone-100 bg-white">
                <th
                  colSpan={5}
                  className="sticky left-0 z-20 bg-white px-3 py-1.5 text-right font-semibold text-stone-400 text-[11px] border-r border-stone-200 sticky-col-shadow"
                >
                  Vs Team
                </th>
                {schedule.matches.map((match) => (
                  <td
                    key={match.colIndex}
                    title={match.vsTeam}
                    className={`px-2 py-1.5 text-center border-r border-stone-100 last:border-r-0 ${
                      match.changedFields.includes('Opponent')
                        ? 'bg-[#fef08a] text-amber-950 font-semibold'
                        : match.isBye
                          ? 'text-stone-400'
                          : 'text-stone-800 font-medium'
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
                  colSpan={5}
                  className="sticky left-0 z-20 bg-[#e6f3f8] px-3 py-1.5 text-right font-semibold text-sky-900 text-[11px] border-r border-stone-200 sticky-col-shadow"
                >
                  Location
                </th>
                {schedule.matches.map((match) => (
                  <td
                    key={match.colIndex}
                    title={match.location}
                    className={`px-2 py-1.5 text-center border-r border-sky-200/50 last:border-r-0 ${
                      match.changedFields.includes('Location')
                        ? 'bg-[#fef08a] text-amber-950 font-semibold'
                        : 'text-sky-950'
                    }`}
                  >
                    <div className="max-w-[108px] print:max-w-none print:whitespace-normal mx-auto truncate">
                      {match.location || '—'}
                    </div>
                  </td>
                ))}
              </tr>
            </thead>

            <tbody>
              {sections.map((section) => (
                <Fragment key={section.label}>
                  <tr className={`border-y border-stone-200/80 ${section.headerClass}`}>
                    <td
                      colSpan={5}
                      className={`sticky left-0 z-10 px-3 py-1 font-bold text-[11px] uppercase tracking-wide border-r border-stone-200 sticky-col-shadow ${section.headerClass}`}
                    >
                      {section.label}
                    </td>
                    {schedule.matches.map((match) => {
                      const summary = getMatchAvailabilitySummary(schedule.players, match.colIndex);
                      const countText = section.label.startsWith('Women')
                        ? `${summary.womenAvailable}/${summary.womenTotal}`
                        : section.label.startsWith('Men')
                          ? `${summary.menAvailable}/${summary.menTotal}`
                          : '';
                      return (
                        <td
                          key={match.colIndex}
                          className="px-2 py-1 text-center text-[10px] font-semibold tabular-nums opacity-75 border-r border-black/5 last:border-r-0"
                        >
                          {countText}
                        </td>
                      );
                    })}
                  </tr>

                  {section.players.map((player) => (
                    <tr key={player.id} className="border-b border-stone-100 hover:bg-stone-50/70">
                      <td className="sticky left-0 z-10 bg-white px-2 py-2 text-center font-semibold text-stone-600 tabular-nums border-r border-stone-200/80">
                        {player.rank || '—'}
                      </td>
                      <td className="sticky left-[44px] z-10 bg-white px-2.5 py-2 w-[144px] min-w-[144px] max-w-[144px] border-r border-stone-200">
                        <span className="font-medium text-stone-800 truncate block print:whitespace-nowrap">
                          {player.name}
                        </span>
                      </td>
                      <td
                        className={`sticky left-[188px] z-10 bg-white px-1.5 py-2 text-center tabular-nums font-semibold border-r border-stone-100 ${
                          player.firstHalfMatches > 0 ? 'text-stone-700' : 'text-stone-300'
                        }`}
                      >
                        {player.firstHalfMatches}
                      </td>
                      <td
                        className={`sticky left-[228px] z-10 bg-white px-1.5 py-2 text-center tabular-nums font-semibold border-r border-stone-100 ${
                          player.secondHalfMatches > 0 ? 'text-stone-700' : 'text-stone-300'
                        }`}
                      >
                        {player.secondHalfMatches}
                      </td>
                      <td
                        className="sticky left-[268px] z-10 bg-white px-1.5 py-2 text-center tabular-nums border-r border-stone-200 sticky-col-shadow"
                        title={`1st Half: ${player.firstHalfMatches} · 2nd Half: ${player.secondHalfMatches} · Total: ${player.scheduledMatches}`}
                      >
                        <span
                          className={
                            player.scheduledMatches > 0
                              ? 'inline-flex items-center justify-center rounded-full bg-stone-100 text-stone-800 px-1.5 py-0.5 text-[11px] font-bold print:bg-transparent print:px-0 print:text-[9px]'
                              : 'text-stone-400 font-medium print:text-[9px]'
                          }
                        >
                          {player.scheduledMatches}
                        </span>
                      </td>
                      {schedule.matches.map((match) => {
                        const cell = player.cells[match.colIndex];
                        return (
                          <td
                            key={match.colIndex}
                            className={`px-2 py-2 text-center border-r border-stone-100 last:border-r-0 ${getLineCellTintClass(cell)}`}
                          >
                            {renderCellContent(cell)}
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
            <span>{item.text}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
