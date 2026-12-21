import { useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, Shield, Sparkles, Users } from 'lucide-react';
import type {
  MatchColumn,
  MatchupTier,
  ParsedSchedule,
  SuggestedLineup,
  TeamMatchupEntry,
} from '../types/schedule';

interface MatchupsViewProps {
  schedule: ParsedSchedule;
}

type TierFilter = 'all' | 'scheduled' | 'favorable' | 'toss-up' | 'underdog';
type SortMode = 'easiest' | 'power-rank';
type LineupViewMode = 'both' | 'a-team' | 'rotation';

function normalizeTeamName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function findScheduledMatchesForOpponent(
  opponent: string,
  matches: MatchColumn[]
): MatchColumn[] {
  const target = normalizeTeamName(opponent);
  if (!target) return [];

  return matches.filter((m) => {
    if (m.isBye || !m.vsTeam) return false;
    const vs = normalizeTeamName(m.vsTeam);
    if (!vs) return false;
    return vs === target || vs.includes(target) || target.includes(vs);
  });
}

function getTierBadgeClasses(tier: MatchupTier): string {
  switch (tier) {
    case 'strong-favorite':
      return 'bg-emerald-100 border-emerald-300 text-emerald-900';
    case 'favorite':
      return 'bg-emerald-50 border-emerald-200 text-emerald-800';
    case 'toss-up':
      return 'bg-amber-50 border-amber-200 text-amber-900';
    case 'underdog':
      return 'bg-red-50 border-red-200 text-red-800';
    default:
      return 'bg-stone-100 border-stone-200 text-stone-700';
  }
}

function getStyleBadgeClasses(style: string): string {
  const lower = style.toLowerCase();
  if (lower.includes('reverse')) {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (lower.includes('in order')) {
    return 'bg-sky-50 text-sky-800 border-sky-200';
  }
  if (lower.includes('2 line')) {
    return 'bg-purple-50 text-purple-800 border-purple-200';
  }
  return 'bg-stone-100 text-stone-700 border-stone-200';
}

function LineupBlock({
  label,
  accentClass,
  chipClass,
  lineup,
}: {
  label: string;
  accentClass: string;
  chipClass: string;
  lineup: SuggestedLineup;
}) {
  if (!lineup.raw) return null;

  return (
    <div className={`rounded-lg border px-3 py-2 print:px-2 print:py-1.5 ${accentClass}`}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wide">{label}</span>
        {lineup.winPctLabel && (
          <span className="text-[11px] font-semibold tabular-nums opacity-80">
            ~{lineup.winPctLabel} win
          </span>
        )}
      </div>

      {lineup.courts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          {lineup.courts.map((c, idx) => (
            <div
              key={`${c.court}-${idx}`}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs ${chipClass}`}
            >
              <span className="font-bold text-[10px] uppercase tracking-tight opacity-70 shrink-0">
                {c.court}
              </span>
              <span className="font-semibold truncate" title={c.pair}>
                {c.pair}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs font-medium">{lineup.raw}</p>
      )}
    </div>
  );
}

export function MatchupsView({ schedule }: MatchupsViewProps) {
  const { matchups, hasMatchupsSheet, matches } = schedule;

  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('easiest');
  const [lineupView, setLineupView] = useState<LineupViewMode>('both');

  const entries = matchups?.entries ?? [];

  const scheduledMap = useMemo(() => {
    const map = new Map<string, MatchColumn[]>();
    for (const entry of entries) {
      map.set(entry.id, findScheduledMatchesForOpponent(entry.opponent, matches));
    }
    return map;
  }, [entries, matches]);

  const counts = useMemo(() => {
    let favorable = 0;
    let tossUp = 0;
    let underdog = 0;
    let scheduled = 0;
    for (const entry of entries) {
      if (entry.tier === 'strong-favorite' || entry.tier === 'favorite') favorable += 1;
      else if (entry.tier === 'toss-up') tossUp += 1;
      else if (entry.tier === 'underdog') underdog += 1;
      if ((scheduledMap.get(entry.id)?.length ?? 0) > 0) scheduled += 1;
    }
    return { favorable, tossUp, underdog, scheduled };
  }, [entries, scheduledMap]);

  const visibleEntries = useMemo(() => {
    const filtered = entries.filter((entry) => {
      if (tierFilter === 'all') return true;
      if (tierFilter === 'scheduled') return (scheduledMap.get(entry.id)?.length ?? 0) > 0;
      if (tierFilter === 'favorable') {
        return entry.tier === 'strong-favorite' || entry.tier === 'favorite';
      }
      return entry.tier === tierFilter;
    });

    const sorted = [...filtered];
    if (sortMode === 'power-rank') {
      sorted.sort((a, b) => (a.powerRank ?? 999) - (b.powerRank ?? 999));
    } else {
      sorted.sort((a, b) => (b.winPct ?? -1) - (a.winPct ?? -1));
    }
    return sorted;
  }, [entries, scheduledMap, sortMode, tierFilter]);

  if (!hasMatchupsSheet || entries.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600 max-w-2xl">
        {hasMatchupsSheet ? (
          <p>No team matchups found in the Team Matchups tab yet.</p>
        ) : (
          <p>
            Team Matchups tab is not synced yet. Paste the updated{' '}
            <code className="font-mono text-xs bg-stone-100 px-1 py-0.5 rounded">
              apps-script/Code.gs
            </code>{' '}
            into Google Apps Script and publish a new version under{' '}
            <strong>Deploy → Manage deployments</strong>.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 print:space-y-2.5">
      {/* Standing & Season Snapshot Banner */}
      <section className="rounded-xl border border-stone-200 bg-white p-4 print:p-3 print:rounded-none print:border-stone-300">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-extrabold tracking-tight text-stone-900">
              {matchups?.title || 'Team Matchups & Suggested Lineups'}
            </h2>
            {matchups?.summary && (
              <p className="text-xs text-stone-600 leading-relaxed">{matchups.summary}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums shrink-0">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 px-2.5 py-0.5">
              {counts.favorable} Favorable
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 text-amber-900 px-2.5 py-0.5">
              {counts.tossUp} Toss-Ups
            </span>
            <span className="rounded-full border border-red-200 bg-red-50 text-red-800 px-2.5 py-0.5">
              {counts.underdog} Underdogs
            </span>
          </div>
        </div>
      </section>

      {/* Filter, Sort & Lineup Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${entries.length})` },
              ...(counts.scheduled > 0
                ? [{ id: 'scheduled' as const, label: `On Schedule (${counts.scheduled})` }]
                : []),
              { id: 'favorable', label: `Favorable (${counts.favorable})` },
              { id: 'toss-up', label: `50/50 (${counts.tossUp})` },
              { id: 'underdog', label: `Underdog (${counts.underdog})` },
            ] as { id: TierFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTierFilter(f.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer border ${
                tierFilter === f.id
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sort switcher */}
          <div
            aria-label="Sort matchups"
            className="inline-flex rounded-lg bg-stone-100 p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => setSortMode('easiest')}
              className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                sortMode === 'easiest' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
              }`}
            >
              Easiest First
            </button>
            <button
              type="button"
              onClick={() => setSortMode('power-rank')}
              className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                sortMode === 'power-rank' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
              }`}
            >
              Power Rank
            </button>
          </div>

          {/* Lineup view switcher */}
          <div
            aria-label="Lineup view"
            className="inline-flex rounded-lg bg-stone-100 p-0.5 text-xs font-semibold"
          >
            {(
              [
                { id: 'both', label: 'Both' },
                { id: 'a-team', label: 'A-Team' },
                { id: 'rotation', label: 'Rotation' },
              ] as { id: LineupViewMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLineupView(opt.id)}
                className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                  lineupView === opt.id ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Matchup Cards */}
      <div className="space-y-3 print:space-y-2">
        {visibleEntries.map((entry: TeamMatchupEntry) => {
          const scheduledDates = scheduledMap.get(entry.id) ?? [];
          const hasNextMatch = scheduledDates.some((m) => m.isNext);

          return (
            <article
              key={entry.id}
              className={`rounded-xl border bg-white overflow-hidden break-inside-avoid print:rounded-none print:border-stone-300 ${
                hasNextMatch ? 'border-[#d94e34]/60 ring-1 ring-[#d94e34]/15' : 'border-stone-200'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-stone-50/70 border-b border-stone-200/80 print:px-3 print:py-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  {entry.powerRankLabel && (
                    <span className="inline-flex items-center rounded-md bg-stone-900 text-white px-2 py-0.5 text-[11px] font-bold tabular-nums shrink-0">
                      {entry.powerRankLabel}
                    </span>
                  )}
                  <h3 className="text-sm font-extrabold text-stone-900 truncate">
                    {entry.opponent}
                  </h3>
                  {entry.oppStyle && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getStyleBadgeClasses(entry.oppStyle)}`}
                    >
                      {entry.isTwoLineAlert && <AlertTriangle className="h-3 w-3" />}
                      <span>{entry.oppStyle}</span>
                    </span>
                  )}
                  {scheduledDates.map((m) => (
                    <span
                      key={m.colIndex}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        m.isNext
                          ? 'bg-[#d94e34] text-white'
                          : 'bg-[#fff3ef] text-[#b83b24] border border-[#d94e34]/30'
                      }`}
                    >
                      <CalendarDays className="h-3 w-3" />
                      <span>{m.isNext ? `Next · ${m.dateLabel}` : m.dateLabel}</span>
                    </span>
                  ))}
                </div>

                {/* Right Outlook + Win% + Exp Courts */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 tabular-nums">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${getTierBadgeClasses(entry.tier)}`}
                  >
                    <span>{entry.outlook}</span>
                    {entry.winPctLabel && (
                      <>
                        <span className="opacity-40">·</span>
                        <span>{entry.winPctLabel}</span>
                      </>
                    )}
                  </span>
                  {entry.expCourtsLabel && (
                    <span className="text-[11px] font-semibold text-stone-500">
                      ~{entry.expCourtsLabel} cts
                    </span>
                  )}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 print:p-3 print:gap-2.5">
                {/* Left: Scouting Snapshot (Key Pairs + Game Plan) */}
                <div className="lg:col-span-5 space-y-2.5">
                  {entry.keyPairs.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-stone-500">
                        <Users className="h-3.5 w-3.5 text-stone-400" />
                        <span>Key Pair{entry.keyPairs.length > 1 ? 's' : ''} to Watch</span>
                      </div>
                      <ul className="space-y-1 text-xs text-stone-800">
                        {entry.keyPairs.map((pair, idx) => (
                          <li key={idx} className="flex items-start gap-1.5 leading-snug">
                            <span className="text-[#d94e34] font-bold mt-0.5">•</span>
                            <span className="font-medium">{pair}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {entry.gamePlan && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-stone-500">
                        <Shield className="h-3.5 w-3.5 text-stone-400" />
                        <span>Team Game Plan</span>
                      </div>
                      <p className="text-xs text-stone-600 leading-relaxed">{entry.gamePlan}</p>
                    </div>
                  )}
                </div>

                {/* Right: Suggested Legal <= 7.0 Lineups */}
                <div className="lg:col-span-7 space-y-2">
                  {(lineupView === 'both' || lineupView === 'a-team') && (
                    <LineupBlock
                      label="Suggested A-Team Lineup"
                      accentClass="bg-emerald-50/50 border-emerald-200/80 text-emerald-950"
                      chipClass="bg-white border-emerald-200/90 text-stone-900"
                      lineup={entry.aTeamLineup}
                    />
                  )}
                  {(lineupView === 'both' || lineupView === 'rotation') && (
                    <LineupBlock
                      label="Rotation Lineup Option"
                      accentClass="bg-sky-50/50 border-sky-200/80 text-sky-950"
                      chipClass="bg-white border-sky-200/90 text-stone-900"
                      lineup={entry.rotationLineup}
                    />
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Footer Note */}
      <p className="flex items-center gap-1.5 text-xs text-stone-500 px-1 print:text-[9px]">
        <Sparkles className="h-3.5 w-3.5 text-[#d94e34] shrink-0 print:hidden" />
        <span>
          Win % reflects expected 3-court match outcome (≤ 7.0 mixed doubles). Lineups are starting
          suggestions and adapt weekly based on player availability.
        </span>
      </p>
    </div>
  );
}
