import { Fragment } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ParsedSchedule, WaiverEntry } from '../types/schedule';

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

  const colCount = 3 + (hasAvailability ? 1 : 0) + (hasNotes ? 1 : 0);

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

  return (
    <div className={`space-y-3 ${hasAvailability || hasNotes ? 'max-w-3xl' : 'max-w-2xl'}`}>
      <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600 tabular-nums px-1">
        <span className="font-bold text-stone-900">
          {signedCount} of {waivers.length} signed
        </span>
        {pendingCount > 0 && (
          <span className="text-red-600 font-semibold">{pendingCount} pending</span>
        )}
        {hasAvailability && (
          <>
            <span className="text-stone-300" aria-hidden="true">·</span>
            <span className="font-bold text-stone-900">
              Availability: {availSentCount} of {waivers.length} sent
            </span>
            {availPartialCount > 0 && (
              <span className="text-amber-700 font-semibold">{availPartialCount} partial</span>
            )}
            {availPendingCount > 0 && (
              <span className="text-red-600 font-semibold">{availPendingCount} not sent</span>
            )}
          </>
        )}
      </div>

      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden print:rounded-none print:border-stone-300">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200 text-stone-600">
              <th className="px-3 py-2 font-bold w-14 text-center">Rank</th>
              <th className="px-3 py-2 font-bold">Name</th>
              <th className="px-3 py-2 font-bold w-32 text-right">Waiver</th>
              {hasAvailability && (
                <th className="px-3 py-2 font-bold w-32 text-right">Availability</th>
              )}
              {hasNotes && <th className="px-3 py-2 font-bold">Notes</th>}
            </tr>
          </thead>
          <tbody>
            {sections.map((section) => (
              <Fragment key={section.label}>
                <tr className={`border-y border-stone-200/80 ${section.headerClass}`}>
                  <td
                    colSpan={colCount}
                    className="px-3 py-1 font-bold text-[11px] uppercase tracking-wide"
                  >
                    {section.label}
                  </td>
                </tr>
                {section.rows.map((entry) => (
                  <tr key={entry.id} className="border-b border-stone-100 last:border-b-0">
                    <td className="px-3 py-2.5 text-center font-semibold text-stone-600 tabular-nums">
                      {entry.rank || '—'}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-stone-900">{entry.name}</td>
                    <td className="px-3 py-2.5 text-right">
                      {entry.status === 'signed' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{entry.statusLabel}</span>
                        </span>
                      ) : entry.status === 'missing' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 font-semibold text-red-700">
                          <XCircle className="h-3.5 w-3.5" />
                          <span>{entry.statusLabel}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 font-semibold text-stone-700">
                          {entry.statusLabel}
                        </span>
                      )}
                    </td>
                    {hasAvailability && (
                      <td className="px-3 py-2.5 text-right">
                        {entry.availabilityStatus === 'sent' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{entry.availabilityLabel}</span>
                          </span>
                        ) : entry.availabilityStatus === 'partial' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 font-semibold text-amber-800">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{entry.availabilityLabel}</span>
                          </span>
                        ) : entry.availabilityStatus === 'pending' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 font-semibold text-red-700">
                            <XCircle className="h-3.5 w-3.5" />
                            <span>{entry.availabilityLabel}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 font-semibold text-stone-700">
                            {entry.availabilityLabel || '—'}
                          </span>
                        )}
                      </td>
                    )}
                    {hasNotes && <td className="px-3 py-2.5 text-stone-600">{entry.notes}</td>}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
