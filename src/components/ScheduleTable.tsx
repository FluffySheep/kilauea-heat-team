import { Fragment } from 'react';
import type { AvailabilityCell, MatchupTier, ParsedSchedule, PlayerRow } from '../types/schedule';
import { getAssignedLineNumber, getMatchAvailabilitySummary } from '../lib/sheetParser';

interface ScheduleTableProps {
  schedule: ParsedSchedule;
}

function getWinPctBadgeClasses(tier: MatchupTier | null): string {
  switch (tier) {
    case 'strong-favorite':
      return 'bg-emerald-100 text-emerald-900';
    case 'favorite':
      return 'bg-emerald-50 text-emerald-800';
    case 'toss-up':
      return 'bg-amber-50 text-amber-900';
    case 'underdog':
      return 'bg-red-50 text-red-800';
    default:
      return 'bg-stone-100 text-stone-700';
  }
}

function getLinePillClasses(label: string): string {
  switch (getAssignedLineNumber(label)) {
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
      <span className="inline-block rounded bg-red-50 text-red-700 px-1.5 py-0.5 text-xs font-bold">
        {cell.label}
      </span>
    );
  }
  if (cell.status === 'tentative') {
    return (
      <span className="inline-block rounded bg-amber-50 text-amber-800 px-1.5 py-0.5 text-xs font-bold">
        {cell.label}
      </span>
    );
  }
  return (
    <span
      className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold ${getLinePillClasses(cell.label)}`}
    >
      {cell.label}
    </span>
  );
}

function getLineTagColorClass(lineNumber: 1 | 2 | 3): string {
  switch (lineNumber) {
    case 1:
      return 'text-emerald-700';
    case 2:
      return 'text-blue-700';
    case 3:
      return 'text-violet-700';
  }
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

  const hasAnyLineWinPct = schedule.matches.some((m) => m.lineWinPcts.length > 0);
  const hasAnyOppCaptain = schedule.matches.some((m) =>
    Boolean(m.oppCaptainName || m.oppCaptainPhone)
  );

  return (
    <div className="space-y-3 print:space-y-2">
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden print:rounded-none print:border-stone-300">
        <div className="overflow-x-auto matrix-scroll print-table-wrap">
          <table className="w-full border-collapse text-left text-xs print-schedule-table">
            <thead>
              {/* Date */}
              <tr className="bg-stone-50 border-b border-stone-200">
                <th className="sticky left-0 z-20 bg-stone-50 px-2.5 py-2 font-bold text-stone-500 w-12 text-center border-r border-stone-200">
                  Rank
                </th>
                <th className="sticky left-12 z-20 bg-stone-50 px-3 py-2 font-bold text-stone-700 min-w-[160px] border-r border-stone-200 sticky-col-shadow">
                  Name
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
                    {match.isNext && (
                      <div className="text-[10px] font-semibold uppercase tracking-wide">Next</div>
                    )}
                  </th>
                ))}
              </tr>

              {/* Time */}
              <tr className="border-b border-stone-100 bg-white">
                <th
                  colSpan={2}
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
                  colSpan={2}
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

              {/* Line Win % (per-line favorability from Row 1) */}
              {hasAnyLineWinPct && (
                <tr className="border-b border-stone-100 bg-white">
                  <th
                    colSpan={2}
                    title="Estimated favorability win % per line (Line 1, Line 2, Line 3)"
                    className="sticky left-0 z-20 bg-white px-3 py-1.5 text-right font-semibold text-stone-400 text-[11px] border-r border-stone-200 sticky-col-shadow"
                  >
                    Line Win %
                  </th>
                  {schedule.matches.map((match) => {
                    if (match.isBye || match.lineWinPcts.length === 0) {
                      return (
                        <td
                          key={match.colIndex}
                          className="px-2 py-1.5 text-center text-[11px] text-stone-400 border-r border-stone-100 last:border-r-0"
                        >
                          —
                        </td>
                      );
                    }
                    return (
                      <td
                        key={match.colIndex}
                        className="px-1.5 py-1.5 text-center tabular-nums border-r border-stone-100 last:border-r-0"
                      >
                        <div className="space-y-0.5">
                          {match.lineWinPcts.map((lw) => (
                            <div
                              key={lw.lineNumber}
                              className="flex items-center justify-center gap-1 text-[10px] leading-tight"
                            >
                              <span
                                className={`font-bold ${getLineTagColorClass(lw.lineNumber)}`}
                              >
                                L{lw.lineNumber}
                              </span>
                              <span
                                className={`rounded px-1 py-0.25 font-bold ${getWinPctBadgeClasses(lw.tier)}`}
                              >
                                {lw.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              )}

              {/* Opp. Captain (only if present) */}
              {hasAnyOppCaptain && (
                <tr className="border-b border-stone-100 bg-white">
                  <th
                    colSpan={2}
                    className="sticky left-0 z-20 bg-white px-3 py-1.5 text-right font-semibold text-stone-400 text-[11px] border-r border-stone-200 sticky-col-shadow"
                  >
                    Opp. Captain
                  </th>
                  {schedule.matches.map((match) => (
                    <td
                      key={match.colIndex}
                      className={`px-2 py-1.5 text-center tabular-nums text-[11px] border-r border-stone-100 last:border-r-0 ${
                        match.changedFields.includes('Opp. Captain Phone')
                          ? 'bg-[#fef08a] text-amber-950 font-semibold'
                          : 'text-stone-600'
                      }`}
                    >
                      {match.oppCaptainName || match.oppCaptainPhone ? (
                        <div className="leading-tight">
                          {match.oppCaptainName && (
                            <div
                              title={match.oppCaptainName}
                              className="font-medium text-stone-700 max-w-[108px] print:max-w-none print:whitespace-normal mx-auto truncate"
                            >
                              {match.oppCaptainName}
                            </div>
                          )}
                          {match.oppCaptainPhone && (
                            <a
                              href={`tel:${match.oppCaptainPhone.replace(/[^\d+]/g, '')}`}
                              className="block hover:text-[#c84b31] hover:underline"
                            >
                              {match.oppCaptainPhone}
                            </a>
                          )}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                  ))}
                </tr>
              )}

              {/* Location */}
              <tr className="border-b border-stone-200 bg-[#e6f3f8]/60">
                <th
                  colSpan={2}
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
                      colSpan={2}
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
                      <td className="sticky left-0 z-10 bg-white px-2.5 py-2 text-center font-semibold text-stone-600 tabular-nums border-r border-stone-200/80">
                        {player.rank || '—'}
                      </td>
                      <td className="sticky left-12 z-10 bg-white px-3 py-2 border-r border-stone-200 sticky-col-shadow">
                        <span className="font-medium text-stone-800 truncate block print:whitespace-nowrap">
                          {player.name}
                        </span>
                      </td>
                      {schedule.matches.map((match) => {
                        const cell = player.cells[match.colIndex];
                        const lineNum =
                          cell?.status === 'assigned' ? getAssignedLineNumber(cell.label) : null;
                        const linePct =
                          lineNum !== null
                            ? match.lineWinPcts.find((lw) => lw.lineNumber === lineNum)
                            : undefined;
                        const cellTitle = linePct
                          ? `${cell?.label} · ${linePct.label} win chance`
                          : undefined;
                        return (
                          <td
                            key={match.colIndex}
                            title={cellTitle}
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
            <span>{item.text}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
