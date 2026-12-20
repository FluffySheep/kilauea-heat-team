import { Fragment } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { AvailabilityCell, ParsedSchedule, PlayerRow } from '../types/schedule';
import { getMatchAvailabilitySummary } from '../lib/sheetParser';
import {
  analyzeMatchPairings,
  formatRating,
  inferMaxCombinedRating,
} from '../lib/mixedDoubles';

interface ScheduleTableProps {
  schedule: ParsedSchedule;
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
    <span className="inline-block rounded bg-emerald-600 text-white px-1.5 py-0.5 text-[11px] font-semibold">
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

  const hasAnyOppPhone = schedule.matches.some((m) => Boolean(m.oppCaptainPhone));
  const maxCombined = inferMaxCombinedRating(schedule.title);
  const limitLabel = formatRating(maxCombined);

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
                <th className="sticky left-12 z-20 bg-stone-50 px-3 py-2 font-bold text-stone-700 min-w-[168px] border-r border-stone-200 sticky-col-shadow">
                  Waiver / Name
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

              {/* Opp. Cpt Phone # (only if present) */}
              {hasAnyOppPhone && (
                <tr className="border-b border-stone-100 bg-white">
                  <th
                    colSpan={2}
                    className="sticky left-0 z-20 bg-white px-3 py-1.5 text-right font-semibold text-stone-400 text-[11px] border-r border-stone-200 sticky-col-shadow"
                  >
                    Opp. Cpt #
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
                      {match.oppCaptainPhone ? (
                        <a
                          href={`tel:${match.oppCaptainPhone.replace(/[^\d+]/g, '')}`}
                          className="hover:text-[#c84b31] hover:underline"
                        >
                          {match.oppCaptainPhone}
                        </a>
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

              {/* 3 Mixed Doubles Lines (<= 7.0) Check */}
              <tr className="border-b border-stone-200 bg-stone-50/70">
                <th
                  colSpan={2}
                  className="sticky left-0 z-20 bg-stone-50 px-3 py-1.5 text-right font-semibold text-stone-500 text-[11px] border-r border-stone-200 sticky-col-shadow"
                  title={`3 mixed doubles courts (1W + 1M, combined NTRP ≤ ${limitLabel})`}
                >
                  ≤ {limitLabel} Lines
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
                  const analysis = analyzeMatchPairings(schedule.players, match.colIndex, maxCombined);
                  const hasIssue = analysis.hasAssignedLineup
                    ? analysis.assignedHasErrors
                    : !analysis.canFieldFullMatch;
                  const label = analysis.hasAssignedLineup
                    ? analysis.assignedHasErrors
                      ? 'Over/Err'
                      : `${analysis.assignedValidCount}/${analysis.requiredLines}`
                    : `${Math.min(analysis.maxLegalLines, analysis.requiredLines)}/${analysis.requiredLines}`;

                  const tooltip = analysis.hasAssignedLineup
                    ? analysis.assignedLines
                        .map((l) =>
                          l.issue
                            ? `${l.lineLabel}: ${l.issue}`
                            : `${l.lineLabel}: ${l.women[0]?.name} + ${l.men[0]?.name} (${l.combinedRating?.toFixed(1)})`
                        )
                        .join('\n')
                    : analysis.shortfallReason ||
                      `Ready: ${analysis.maxLegalLines} legal ≤ ${limitLabel} mixed pairs possible`;

                  return (
                    <td
                      key={match.colIndex}
                      title={tooltip}
                      className="px-2 py-1.5 text-center tabular-nums border-r border-stone-100 last:border-r-0"
                    >
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${
                          hasIssue
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {label}
                      </span>
                    </td>
                  );
                })}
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
                        <div className="flex items-center gap-1.5">
                          {player.waiverStatus === 'signed' ? (
                            <CheckCircle2
                              className="h-3.5 w-3.5 print:h-2.5 print:w-2.5 text-emerald-600 shrink-0"
                              aria-label="Waiver signed"
                            />
                          ) : player.waiverStatus === 'missing' ? (
                            <XCircle
                              className="h-3.5 w-3.5 print:h-2.5 print:w-2.5 text-red-500 shrink-0"
                              aria-label="Waiver pending"
                            />
                          ) : null}
                          <span className="font-medium text-stone-800 truncate print:whitespace-nowrap">
                            {player.name}
                          </span>
                        </div>
                      </td>
                      {schedule.matches.map((match) => {
                        const cell = player.cells[match.colIndex];
                        return (
                          <td
                            key={match.colIndex}
                            className={`px-2 py-2 text-center border-r border-stone-100 last:border-r-0 ${
                              cell?.isScheduleChange
                                ? 'bg-[#fef08a]'
                                : cell?.isLineupHighlight
                                  ? 'bg-emerald-50'
                                  : ''
                            }`}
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
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Waiver signed
        </span>
        <span className="inline-flex items-center gap-1">
          <XCircle className="h-3.5 w-3.5 text-red-500" /> Waiver pending
        </span>
        {schedule.legend.map((item, idx) => (
          <span key={idx} className="inline-flex items-center gap-1.5">
            {item.isYellow && (
              <span className="inline-block h-3 w-3 rounded-xs bg-[#fef08a] border border-amber-400" />
            )}
            <span>{item.text}</span>
          </span>
        ))}
        <span>3 mixed courts (1W + 1M, combined ≤ {limitLabel})</span>
      </div>
    </div>
  );
}
