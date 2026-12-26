import { Fragment, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  XCircle,
} from 'lucide-react';
import type {
  BallActionType,
  ParsedSchedule,
  PlayerBallBalance,
} from '../types/schedule';

interface BallsTrackerProps {
  schedule: ParsedSchedule;
}

type BallFilter = 'all' | 'needs_refill' | 'has_balls' | 'not_issued';

function getActionBadgeClass(action: BallActionType): string {
  switch (action) {
    case 'issued':
      return 'bg-sky-50 border-sky-200 text-sky-800';
    case 'refill':
      return 'bg-emerald-50 border-emerald-200 text-emerald-700';
    case 'used':
      return 'bg-amber-50 border-amber-200 text-amber-800';
    case 'returned':
      return 'bg-stone-100 border-stone-200 text-stone-700';
    default:
      return 'bg-stone-100 border-stone-200 text-stone-700';
  }
}

export function BallsTracker({ schedule }: BallsTrackerProps) {
  const { balls, hasBallsSheet } = schedule;
  const [filter, setFilter] = useState<BallFilter>('all');

  if (!hasBallsSheet && balls.players.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
        <p>
          Balls tab is not synced yet. Paste the updated{' '}
          <code className="font-mono text-xs bg-stone-100 px-1 py-0.5 rounded">
            apps-script/Code.gs
          </code>{' '}
          into Google Apps Script and publish a new version under{' '}
          <strong>Deploy → Manage deployments</strong>.
        </p>
      </div>
    );
  }

  if (balls.players.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
        <p>No player entries found in the Balls tab yet.</p>
      </div>
    );
  }

  const totalPlayers = balls.players.length;
  const totalDistributed = balls.players.reduce((sum, p) => sum + p.distributed, 0);
  const totalUsed = balls.players.reduce((sum, p) => sum + p.used, 0);
  const totalOnHand = balls.players.reduce((sum, p) => sum + p.onHand, 0);
  const holdingCount = balls.players.filter((p) => p.onHand > 0).length;
  const needsRefillCount = balls.players.filter(
    (p) => p.status === 'low' || p.status === 'out'
  ).length;
  const notIssuedCount = balls.players.filter((p) => p.status === 'not_issued').length;
  const hasStartingStock = balls.startingStock !== null;
  const reserveLeft = hasStartingStock ? balls.startingStock! - totalDistributed : null;

  const filteredPlayers = balls.players.filter((p) => {
    if (filter === 'needs_refill') return p.status === 'low' || p.status === 'out';
    if (filter === 'has_balls') return p.onHand > 0;
    if (filter === 'not_issued') return p.status === 'not_issued';
    return true;
  });

  const filteredDistributed = filteredPlayers.reduce((sum, p) => sum + p.distributed, 0);
  const filteredUsed = filteredPlayers.reduce((sum, p) => sum + p.used, 0);
  const filteredOnHand = filteredPlayers.reduce((sum, p) => sum + p.onHand, 0);

  const women = filteredPlayers.filter((p) => p.group === 'women');
  const men = filteredPlayers.filter((p) => p.group === 'men');
  const other = filteredPlayers.filter((p) => p.group === 'other');

  const sections: { label: string; headerClass: string; rows: PlayerBallBalance[] }[] = [];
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

  const filterButtons: { key: BallFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: totalPlayers },
    { key: 'needs_refill', label: 'Needs Refill', count: needsRefillCount },
    { key: 'has_balls', label: 'Has Balls', count: holdingCount },
    { key: 'not_issued', label: 'Not Issued', count: notIssuedCount },
  ];

  const reversedLog = [...balls.log].reverse();

  return (
    <div className="space-y-4 max-w-4xl">
      {/* KPI Summary Strip */}
      <div
        className={`grid grid-cols-2 ${
          hasStartingStock ? 'sm:grid-cols-5' : 'sm:grid-cols-4'
        } gap-2.5 tabular-nums`}
      >
        <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
            Holding Balls
          </p>
          <p className="text-lg font-extrabold text-stone-900 leading-tight mt-0.5">
            {holdingCount} of {totalPlayers}
          </p>
          <p className="text-[11px] text-stone-500">
            {totalOnHand} {totalOnHand === 1 ? 'ball' : 'balls'} on hand
          </p>
        </div>

        <div
          className={`rounded-xl border px-3.5 py-2.5 ${
            needsRefillCount > 0
              ? 'border-amber-200 bg-amber-50/60'
              : 'border-stone-200 bg-white'
          }`}
        >
          <p
            className={`text-[11px] font-semibold uppercase tracking-wide ${
              needsRefillCount > 0 ? 'text-amber-800' : 'text-stone-500'
            }`}
          >
            Needs Refill
          </p>
          <p
            className={`text-lg font-extrabold leading-tight mt-0.5 ${
              needsRefillCount > 0 ? 'text-amber-900' : 'text-stone-900'
            }`}
          >
            {needsRefillCount}
          </p>
          <p className="text-[11px] text-stone-500">
            Target {balls.targetPerPlayer} / player
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
            Distributed
          </p>
          <p className="text-lg font-extrabold text-stone-900 leading-tight mt-0.5">
            {totalDistributed}
          </p>
          <p className="text-[11px] text-stone-500">total balls</p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
            Used
          </p>
          <p className="text-lg font-extrabold text-stone-900 leading-tight mt-0.5">
            {totalUsed}
          </p>
          <p className="text-[11px] text-stone-500">total balls</p>
        </div>

        {hasStartingStock && reserveLeft !== null && (
          <div className="col-span-2 sm:col-span-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
              Captain Reserve
            </p>
            <p className="text-lg font-extrabold text-stone-900 leading-tight mt-0.5">
              {reserveLeft} / {balls.startingStock}
            </p>
            <p className="text-[11px] text-stone-500">left to issue</p>
          </div>
        )}
      </div>

      {/* Filter Pills */}
      <div
        role="group"
        aria-label="Filter players by ball status"
        className="flex flex-wrap items-center gap-1.5 print:hidden"
      >
        {filterButtons.map((btn) => {
          const isActive = filter === btn.key;
          return (
            <button
              key={btn.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => setFilter(btn.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer tabular-nums border ${
                isActive
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              }`}
            >
              <span>{btn.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.25 text-[10px] ${
                  isActive ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
                }`}
              >
                {btn.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Player Balances Table */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden print:rounded-none print:border-stone-300">
        {filteredPlayers.length === 0 ? (
          <div className="p-6 text-center text-xs text-stone-500">
            {filter === 'needs_refill'
              ? 'No players currently need a refill.'
              : filter === 'has_balls'
                ? 'No players are currently holding balls.'
                : 'No players match this filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-stone-600">
                  <th className="px-2 sm:px-3 py-2 font-bold w-10 sm:w-14 text-center">Rank</th>
                  <th className="px-2 sm:px-3 py-2 font-bold">Name</th>
                  <th className="px-2 sm:px-3 py-2 font-bold text-center whitespace-nowrap">
                    Distributed
                  </th>
                  <th className="px-2 sm:px-3 py-2 font-bold text-center whitespace-nowrap">
                    Used
                  </th>
                  <th className="px-2 sm:px-3 py-2 font-bold text-center whitespace-nowrap">
                    On Hand
                  </th>
                  <th className="px-2 sm:px-3 py-2 font-bold text-right whitespace-nowrap">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {sections.map((section) => (
                  <Fragment key={section.label}>
                    <tr className={`border-y border-stone-200/80 ${section.headerClass}`}>
                      <td
                        colSpan={6}
                        className="px-2 sm:px-3 py-1 font-bold text-[11px] uppercase tracking-wide"
                      >
                        {section.label}
                      </td>
                    </tr>
                    {section.rows.map((player) => (
                      <tr key={player.id} className="border-b border-stone-100 last:border-b-0">
                        <td className="px-2 sm:px-3 py-2.5 text-center font-semibold text-stone-600 tabular-nums">
                          {player.rank || '—'}
                        </td>
                        <td className="px-2 sm:px-3 py-2.5 font-medium text-stone-900 whitespace-nowrap">
                          {player.name}
                        </td>
                        <td className="px-2 sm:px-3 py-2.5 text-center text-stone-700 tabular-nums">
                          {player.distributed}
                        </td>
                        <td className="px-2 sm:px-3 py-2.5 text-center text-stone-700 tabular-nums">
                          {player.used}
                        </td>
                        <td className="px-2 sm:px-3 py-2.5 text-center font-bold text-stone-900 tabular-nums">
                          {player.onHand}
                        </td>
                        <td className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap">
                          {player.status === 'stocked' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 sm:px-2.5 py-0.5 font-semibold text-emerald-700 whitespace-nowrap">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>{player.statusLabel}</span>
                            </span>
                          ) : player.status === 'low' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 sm:px-2.5 py-0.5 font-semibold text-amber-800 whitespace-nowrap">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span>{player.statusLabel}</span>
                            </span>
                          ) : player.status === 'out' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2 sm:px-2.5 py-0.5 font-semibold text-red-700 whitespace-nowrap">
                              <XCircle className="h-3.5 w-3.5 shrink-0" />
                              <span>{player.statusLabel}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 border border-stone-200 px-2 sm:px-2.5 py-0.5 font-semibold text-stone-600 whitespace-nowrap">
                              <CircleDashed className="h-3.5 w-3.5 shrink-0" />
                              <span>{player.statusLabel}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-stone-50 border-t border-stone-200 font-bold text-stone-900 tabular-nums">
                  <td className="px-2 sm:px-3 py-2 text-center">—</td>
                  <td className="px-2 sm:px-3 py-2">
                    Total ({filteredPlayers.length}{' '}
                    {filteredPlayers.length === 1 ? 'player' : 'players'})
                  </td>
                  <td className="px-2 sm:px-3 py-2 text-center">{filteredDistributed}</td>
                  <td className="px-2 sm:px-3 py-2 text-center">{filteredUsed}</td>
                  <td className="px-2 sm:px-3 py-2 text-center">{filteredOnHand}</td>
                  <td className="px-2 sm:px-3 py-2 text-right text-stone-600 font-semibold">
                    {filter === 'all' ? `${holdingCount} holding` : ''}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Activity Log Section */}
      <section className="rounded-xl border border-stone-200 bg-white overflow-hidden print:rounded-none print:border-stone-300">
        <div className="px-3 sm:px-4 py-2.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
          <h2 className="text-xs font-bold text-stone-800 uppercase tracking-wide">
            Activity Log ({balls.log.length})
          </h2>
          {balls.log.length > 0 && (
            <span className="text-[11px] text-stone-500">Newest first</span>
          )}
        </div>

        {balls.log.length === 0 ? (
          <div className="p-5 text-xs text-stone-500">
            No distributions or usage have been recorded yet. Log each handout, refill,
            or used ball in the <strong>Balls</strong> tab in Google Sheets to update
            balances automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-600">
                  <th className="px-2 sm:px-3 py-2 font-bold whitespace-nowrap">Date</th>
                  <th className="px-2 sm:px-3 py-2 font-bold whitespace-nowrap">Player</th>
                  <th className="px-2 sm:px-3 py-2 font-bold whitespace-nowrap">Action</th>
                  <th className="px-2 sm:px-3 py-2 font-bold text-center whitespace-nowrap">
                    Qty
                  </th>
                  <th className="px-2 sm:px-3 py-2 font-bold">Match / Notes</th>
                </tr>
              </thead>
              <tbody>
                {reversedLog.map((entry) => (
                  <tr key={entry.id} className="border-b border-stone-100 last:border-b-0">
                    <td className="px-2 sm:px-3 py-2 text-stone-600 tabular-nums whitespace-nowrap">
                      {entry.date || '—'}
                    </td>
                    <td className="px-2 sm:px-3 py-2 font-medium text-stone-900 whitespace-nowrap">
                      {entry.playerName || '—'}
                    </td>
                    <td className="px-2 sm:px-3 py-2 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${getActionBadgeClass(
                          entry.action
                        )}`}
                      >
                        {entry.actionLabel}
                      </span>
                    </td>
                    <td className="px-2 sm:px-3 py-2 text-center font-semibold text-stone-800 tabular-nums">
                      {entry.qty}
                    </td>
                    <td className="px-2 sm:px-3 py-2 text-stone-600">
                      {entry.notes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
