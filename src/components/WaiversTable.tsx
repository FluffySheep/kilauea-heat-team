import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ParsedSchedule, PlayerBallBalance, WaiverEntry } from '../types/schedule';
import { normalizePlayerKey } from '../lib/ballAssignments';

interface WaiversTableProps {
  schedule: ParsedSchedule;
}

export function WaiversTable({ schedule }: WaiversTableProps) {
  const { waivers, hasWaiversSheet } = schedule;

  if (waivers.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
        {hasWaiversSheet ? (
          <p>No waiver entries found in the Waivers tab yet.</p>
        ) : (
          <p>
            Waivers tab is not synced yet. Paste the updated{' '}
            <code className="font-mono text-xs bg-stone-100 px-1 py-0.5 rounded">apps-script/Code.gs</code>{' '}
            into Google Apps Script and publish a new version under{' '}
            <strong>Deploy → Manage deployments</strong>.
          </p>
        )}
      </div>
    );
  }

  const signedCount = waivers.filter((w) => w.status === 'signed').length;
  const pendingCount = waivers.filter((w) => w.status === 'missing').length;
  const hasAvailability = waivers.some(
    (w) => w.availabilityStatus !== 'unknown' || Boolean(w.availabilityLabel)
  );
  const availSentCount = waivers.filter((w) => w.availabilityStatus === 'sent').length;
  const availPartialCount = waivers.filter((w) => w.availabilityStatus === 'partial').length;
  const availPendingCount = waivers.filter((w) => w.availabilityStatus === 'pending').length;
  const hasNotes = waivers.some((w) => Boolean(w.notes));
  const hasBalls = schedule.balls.players.length > 0;
  const targetPerPlayer = schedule.balls.targetPerPlayer;
  const totalBallsOnHand = schedule.balls.players.reduce((sum, p) => sum + p.onHand, 0);
  const ballsByPlayer = new Map<string, PlayerBallBalance>();
  for (const p of schedule.balls.players) {
    ballsByPlayer.set(normalizePlayerKey(p.name), p);
  }

  const colCount = 3 + (hasAvailability ? 1 : 0) + (hasBalls ? 1 : 0) + (hasNotes ? 1 : 0);

  const women = waivers.filter((w) => w.group === 'women');
  const men = waivers.filter((w) => w.group === 'men');
  const other = waivers.filter((w) => w.group === 'other');

  const sections: { label: string; headerClass: string; rows: WaiverEntry[] }[] = [];
  if (women.length > 0) {
    sections.push({
      label: `Women (${women.length})`,
      headerClass: 'bg-rose-50 text-rose-900',
      rows: women,
    });
  }
  if (men.length > 0) {
    sections.push({
      label: `Men (${men.length})`,
      headerClass: 'bg-sky-50 text-sky-900',
      rows: men,
    });
  }
  if (other.length > 0) {
    sections.push({
      label: `Roster (${other.length})`,
      headerClass: 'bg-stone-100 text-stone-800',
      rows: other,
    });
  }

  const useTwoColPrint = sections.length >= 2;

  return (
    <div
      className={`space-y-3 print:space-y-1.5 print:max-w-none ${hasAvailability || hasBalls || hasNotes ? 'max-w-3xl' : 'max-w-2xl'}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 tabular-nums px-1 print:gap-x-2 print:text-[9.5px] print:text-stone-800 print:px-0">
        <span className="hidden print:inline font-extrabold uppercase tracking-wide text-stone-900">
          Team Checklist
        </span>
        <span className="hidden print:inline text-stone-300" aria-hidden="true">·</span>
        <span className="font-bold text-stone-900">
          {hasAvailability ? `Waivers: ${signedCount} of ${waivers.length} signed` : `${signedCount} of ${waivers.length} signed`}
        </span>
        {pendingCount > 0 && (
          <span className="text-red-600 font-semibold">{pendingCount} pending</span>
        )}
        {hasAvailability && (
          <>
            <span className="text-stone-300" aria-hidden="true">·</span>
            <span className="font-bold text-stone-900">
              Schedule sent: {availSentCount} of {waivers.length}
            </span>
            {availPartialCount > 0 && (
              <span className="text-amber-700 font-semibold">{availPartialCount} partial</span>
            )}
            {availPendingCount > 0 && (
              <span className="text-red-600 font-semibold">{availPendingCount} not sent</span>
            )}
          </>
        )}
        {hasBalls && (
          <>
            <span className="text-stone-300" aria-hidden="true">·</span>
            <span className="font-bold text-stone-900">
              Balls on hand: {totalBallsOnHand}
            </span>
          </>
        )}
      </div>

      <div
        className={`rounded-xl border border-stone-200 bg-white overflow-hidden print:rounded-none ${
          useTwoColPrint
            ? 'print:border-0 print:bg-transparent print:overflow-visible'
            : 'print:border-stone-300'
        }`}
      >
        <div className="overflow-x-auto print-table-wrap">
          <table
            className={`w-full border-collapse text-left text-xs print-waivers-table ${
              useTwoColPrint ? 'print-waivers-two-col' : ''
            }`}
          >
            <thead className={useTwoColPrint ? 'print:hidden' : ''}>
              <tr className="bg-stone-50 border-b border-stone-200 text-stone-600">
                <th className="px-2 sm:px-3 py-2 font-bold w-10 sm:w-14 text-center">Rank</th>
                <th className="px-2 sm:px-3 py-2 font-bold">Name</th>
                <th className="px-2 sm:px-3 py-2 font-bold text-right whitespace-nowrap">Waiver</th>
                {hasAvailability && (
                  <th className="px-2 sm:px-3 py-2 font-bold text-right whitespace-nowrap">
                    Schedule Sent
                  </th>
                )}
                {hasBalls && (
                  <th className="px-2 sm:px-3 py-2 font-bold text-right whitespace-nowrap">
                    Balls
                  </th>
                )}
                {hasNotes && <th className="px-2 sm:px-3 py-2 font-bold">Notes</th>}
              </tr>
            </thead>
            {sections.map((section) => (
              <tbody key={section.label} className="print-waivers-section">
                <tr className={`border-y border-stone-200/80 ${section.headerClass}`}>
                  {useTwoColPrint ? (
                    <>
                      <td
                        colSpan={2}
                        className="px-2 sm:px-3 py-1 font-bold text-[11px] uppercase tracking-wide"
                      >
                        {section.label}
                      </td>
                      <td className="px-2 sm:px-3 py-1 text-right font-semibold text-[10px] uppercase tracking-wide opacity-80 whitespace-nowrap">
                        <span className="hidden print:inline">Waiver</span>
                      </td>
                      {hasAvailability && (
                        <td className="px-2 sm:px-3 py-1 text-right font-semibold text-[10px] uppercase tracking-wide opacity-80 whitespace-nowrap">
                          <span className="hidden print:inline">Schedule Sent</span>
                        </td>
                      )}
                      {hasBalls && (
                        <td className="px-2 sm:px-3 py-1 text-right font-semibold text-[10px] uppercase tracking-wide opacity-80 whitespace-nowrap">
                          <span className="hidden print:inline">Balls</span>
                        </td>
                      )}
                      {hasNotes && (
                        <td className="px-2 sm:px-3 py-1 font-semibold text-[10px] uppercase tracking-wide opacity-80">
                          <span className="hidden print:inline">Notes</span>
                        </td>
                      )}
                    </>
                  ) : (
                    <td
                      colSpan={colCount}
                      className="px-2 sm:px-3 py-1 font-bold text-[11px] uppercase tracking-wide"
                    >
                      {section.label}
                    </td>
                  )}
                </tr>
                {section.rows.map((entry) => (
                  <tr key={entry.id} className="border-b border-stone-100 last:border-b-0">
                    <td className="px-2 sm:px-3 py-2.5 text-center font-semibold text-stone-600 tabular-nums">
                      {entry.rank || '—'}
                    </td>
                    <td className="px-2 sm:px-3 py-2.5 font-medium text-stone-900 whitespace-nowrap">
                      {entry.name}
                    </td>
                    <td className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap">
                      {entry.status === 'signed' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 sm:px-2.5 py-0.5 font-semibold text-emerald-700 whitespace-nowrap print:px-1.5 print:py-0 print:text-[8.5px] print:gap-0.5">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 print:h-2.5 print:w-2.5" />
                          <span>{entry.statusLabel}</span>
                        </span>
                      ) : entry.status === 'missing' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2 sm:px-2.5 py-0.5 font-semibold text-red-700 whitespace-nowrap print:px-1.5 print:py-0 print:text-[8.5px] print:gap-0.5">
                          <XCircle className="h-3.5 w-3.5 shrink-0 print:h-2.5 print:w-2.5" />
                          <span>{entry.statusLabel}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-stone-100 px-2 sm:px-2.5 py-0.5 font-semibold text-stone-700 whitespace-nowrap print:px-1.5 print:py-0 print:text-[8.5px] print:gap-0.5">
                          {entry.statusLabel}
                        </span>
                      )}
                    </td>
                    {hasAvailability && (
                      <td className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap">
                        {entry.availabilityStatus === 'sent' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 sm:px-2.5 py-0.5 font-semibold text-emerald-700 whitespace-nowrap print:px-1.5 print:py-0 print:text-[8.5px] print:gap-0.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 print:h-2.5 print:w-2.5" />
                            <span>{entry.availabilityLabel}</span>
                          </span>
                        ) : entry.availabilityStatus === 'partial' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 sm:px-2.5 py-0.5 font-semibold text-amber-800 whitespace-nowrap print:px-1.5 print:py-0 print:text-[8.5px] print:gap-0.5">
                            <Clock className="h-3.5 w-3.5 shrink-0 print:h-2.5 print:w-2.5" />
                            <span>{entry.availabilityLabel}</span>
                          </span>
                        ) : entry.availabilityStatus === 'pending' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2 sm:px-2.5 py-0.5 font-semibold text-red-700 whitespace-nowrap print:px-1.5 print:py-0 print:text-[8.5px] print:gap-0.5">
                            <XCircle className="h-3.5 w-3.5 shrink-0 print:h-2.5 print:w-2.5" />
                            <span>{entry.availabilityLabel}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-stone-100 px-2 sm:px-2.5 py-0.5 font-semibold text-stone-700 whitespace-nowrap print:px-1.5 print:py-0 print:text-[8.5px] print:gap-0.5">
                            {entry.availabilityLabel || '—'}
                          </span>
                        )}
                      </td>
                    )}
                    {hasBalls && (() => {
                      const ballEntry = ballsByPlayer.get(normalizePlayerKey(entry.name));
                      const onHand = ballEntry ? ballEntry.onHand : null;
                      return (
                        <td className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                          {onHand === null ? (
                            <span className="text-stone-400 font-medium">—</span>
                          ) : onHand >= targetPerPlayer ? (
                            <span className="inline-flex items-center justify-center min-w-[26px] rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-bold text-emerald-700 print:px-1.5 print:py-0 print:text-[8.5px]">
                              {onHand}
                            </span>
                          ) : onHand > 0 ? (
                            <span className="inline-flex items-center justify-center min-w-[26px] rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 font-bold text-amber-800 print:px-1.5 print:py-0 print:text-[8.5px]">
                              {onHand}
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center min-w-[26px] rounded-full bg-stone-100 px-2 py-0.5 font-semibold text-stone-500 print:px-1.5 print:py-0 print:text-[8.5px]">
                              {onHand}
                            </span>
                          )}
                        </td>
                      );
                    })()}
                    {hasNotes && <td className="px-2 sm:px-3 py-2.5 text-stone-600">{entry.notes}</td>}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </div>
    </div>
  );
}
