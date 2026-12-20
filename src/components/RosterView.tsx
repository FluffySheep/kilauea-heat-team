import { useState } from 'react';
import { CheckCircle2, Scale, Users, XCircle } from 'lucide-react';
import type { ParsedSchedule, PlayerRow } from '../types/schedule';
import {
  formatRating,
  getTeamRatingBreakdown,
  inferMaxCombinedRating,
} from '../lib/mixedDoubles';

interface RosterViewProps {
  schedule: ParsedSchedule;
  highlightedPlayerId: string;
  onHighlightPlayer: (playerId: string) => void;
}

type WaiverFilter = 'all' | 'missing' | 'signed';

export function RosterView({
  schedule,
  highlightedPlayerId,
  onHighlightPlayer,
}: RosterViewProps) {
  const [waiverFilter, setWaiverFilter] = useState<WaiverFilter>('all');

  const signedCount = schedule.players.filter((p) => p.waiverStatus === 'signed').length;
  const missingCount = schedule.players.filter((p) => p.waiverStatus === 'missing').length;
  const totalCount = schedule.players.length;
  const waiverPct = totalCount > 0 ? Math.round((signedCount / totalCount) * 100) : 0;

  const filterFn = (p: PlayerRow) => {
    if (waiverFilter === 'signed') return p.waiverStatus === 'signed';
    if (waiverFilter === 'missing') return p.waiverStatus === 'missing';
    return true;
  };

  const women = schedule.players.filter((p) => p.group === 'women' && filterFn(p));
  const men = schedule.players.filter((p) => p.group === 'men' && filterFn(p));
  const maxCombined = inferMaxCombinedRating(schedule.title);
  const breakdown = getTeamRatingBreakdown(schedule.players, maxCombined);
  const limitLabel = formatRating(maxCombined);

  return (
    <div className="space-y-5">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-stone-200/90 p-4">
          <p className="text-xs font-semibold text-stone-500">Total Roster</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1 tabular-nums">{totalCount}</p>
        </div>
        <div className="rounded-2xl bg-white border border-rose-200/70 p-4">
          <p className="text-xs font-semibold text-rose-700">Women</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1 tabular-nums">
            {schedule.players.filter((p) => p.group === 'women').length}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-sky-200/70 p-4">
          <p className="text-xs font-semibold text-sky-700">Men</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1 tabular-nums">
            {schedule.players.filter((p) => p.group === 'men').length}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-emerald-200/80 p-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-emerald-700">Waivers Signed</span>
            <span className="text-stone-500 tabular-nums">{waiverPct}%</span>
          </div>
          <p className="text-2xl font-extrabold text-stone-900 mt-1 tabular-nums">
            {signedCount} <span className="text-sm font-semibold text-stone-400">/ {totalCount}</span>
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${waiverPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3-Line Mixed Doubles Pairing Rules & Rating Breakdown */}
      <div className="rounded-2xl bg-white border border-stone-200/90 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#c84b31]" />
            <h2 className="text-sm font-extrabold text-stone-900">
              3-Line {limitLabel} Mixed Doubles Pairing Guide
            </h2>
          </div>
          <span className="text-xs font-semibold text-stone-500">
            Each match = 3 courts (1 Woman + 1 Man, combined NTRP ≤ {limitLabel})
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-rose-50/50 border border-rose-200/70 p-3">
            <p className="font-bold text-rose-900 mb-1.5">Women Ratings</p>
            <div className="flex flex-wrap gap-1.5 tabular-nums">
              {breakdown.womenByRating.map((r) => (
                <span
                  key={r.label}
                  className="rounded-md bg-white border border-rose-200 px-2 py-0.5 font-semibold text-rose-900"
                >
                  {r.count}× {r.label}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-sky-50/50 border border-sky-200/70 p-3">
            <p className="font-bold text-sky-900 mb-1.5">Men Ratings</p>
            <div className="flex flex-wrap gap-1.5 tabular-nums">
              {breakdown.menByRating.map((r) => (
                <span
                  key={r.label}
                  className="rounded-md bg-white border border-sky-200 px-2 py-0.5 font-semibold text-sky-900"
                >
                  {r.count}× {r.label}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3">
            <p className="font-bold text-stone-800 mb-1.5">Legal ≤ {limitLabel} Pairs</p>
            <div className="flex flex-wrap gap-1.5 tabular-nums">
              {breakdown.compatibleCombos.map((c) => (
                <span
                  key={`${c.womanRating}-${c.manRating}`}
                  className="rounded-md bg-white border border-stone-200 px-2 py-0.5 font-semibold text-stone-700"
                >
                  {formatRating(c.womanRating)}W + {formatRating(c.manRating)}M ={' '}
                  <strong className="text-emerald-700">{formatRating(c.combined)}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>

        {breakdown.keyConstraints.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-stone-600">
            <span className="font-semibold text-stone-500">Key pairing rules:</span>
            {breakdown.keyConstraints.map((rule) => (
              <span
                key={rule}
                className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 font-semibold text-amber-900 tabular-nums"
              >
                {rule}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setWaiverFilter('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
            waiverFilter === 'all'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
          }`}
        >
          All ({totalCount})
        </button>
        <button
          type="button"
          onClick={() => setWaiverFilter('missing')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
            waiverFilter === 'missing'
              ? 'bg-red-600 text-white border-red-600'
              : 'bg-white text-red-700 border-red-200 hover:bg-red-50'
          }`}
        >
          <XCircle className="h-3.5 w-3.5" />
          <span>Waiver Pending ({missingCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setWaiverFilter('signed')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
            waiverFilter === 'signed'
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Waiver Signed ({signedCount})</span>
        </button>
      </div>

      {/* Grouped Roster Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RosterGroupCard
          title="Women"
          headerClass="bg-rose-50 text-rose-950 border-rose-200/80"
          schedule={schedule}
          players={women}
          highlightedPlayerId={highlightedPlayerId}
          onHighlightPlayer={onHighlightPlayer}
        />
        <RosterGroupCard
          title="Men"
          headerClass="bg-sky-50 text-sky-950 border-sky-200/80"
          schedule={schedule}
          players={men}
          highlightedPlayerId={highlightedPlayerId}
          onHighlightPlayer={onHighlightPlayer}
        />
      </div>
    </div>
  );
}

interface RosterGroupCardProps {
  title: string;
  headerClass: string;
  schedule: ParsedSchedule;
  players: PlayerRow[];
  highlightedPlayerId: string;
  onHighlightPlayer: (playerId: string) => void;
}

function RosterGroupCard({
  title,
  headerClass,
  schedule,
  players,
  highlightedPlayerId,
  onHighlightPlayer,
}: RosterGroupCardProps) {
  return (
    <div className="rounded-2xl border border-stone-200/90 bg-white overflow-hidden shadow-xs">
      <div className={`px-4 py-3 border-b flex items-center justify-between ${headerClass}`}>
        <div className="flex items-center gap-2 font-extrabold text-sm">
          <Users className="h-4 w-4 opacity-70" />
          <span>{title}</span>
        </div>
        <span className="text-xs font-bold opacity-75 tabular-nums">{players.length} shown</span>
      </div>

      {players.length === 0 ? (
        <div className="p-6 text-center text-xs text-stone-400">No players match this filter.</div>
      ) : (
        <ul className="divide-y divide-stone-100">
          {players.map((player) => {
            const unavailableDates = schedule.matches
              .filter((m) => player.cells[m.colIndex]?.status === 'unavailable')
              .map((m) => m.dateLabel);
            const isHighlighted = player.id === highlightedPlayerId;

            return (
              <li
                key={player.id}
                className={`p-4 transition ${isHighlighted ? 'bg-[#fff7f4]' : 'hover:bg-stone-50/70'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-stone-100 text-stone-800 font-extrabold text-sm tabular-nums shrink-0">
                      {player.rank || '—'}
                    </span>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onHighlightPlayer(isHighlighted ? '' : player.id)}
                        className="font-bold text-sm text-stone-900 hover:text-[#c84b31] text-left truncate block cursor-pointer"
                        title="Highlight this player across the schedule"
                      >
                        {player.name}
                      </button>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {player.waiverStatus === 'signed' && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Waiver Signed</span>
                          </span>
                        )}
                        {player.waiverStatus === 'missing' && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Waiver Pending</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onHighlightPlayer(isHighlighted ? '' : player.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition shrink-0 cursor-pointer ${
                      isHighlighted
                        ? 'bg-[#d94e34] text-white border-[#d94e34]'
                        : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {isHighlighted ? 'Highlighted' : 'Highlight'}
                  </button>
                </div>

                {unavailableDates.length > 0 && (
                  <div className="mt-2.5 pl-13 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-stone-400 font-medium">Unavailable:</span>
                    {unavailableDates.map((d) => (
                      <span
                        key={d}
                        className="rounded-md bg-red-50 text-red-700 border border-red-200/70 px-1.5 py-0.5 font-semibold tabular-nums"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
