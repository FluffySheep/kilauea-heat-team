import {
  AlertTriangle,
  CalendarPlus,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  Users,
} from 'lucide-react';
import type { MatchColumn, ParsedSchedule, PlayerRow } from '../types/schedule';
import { getMatchAvailabilitySummary } from '../lib/sheetParser';
import { analyzeMatchPairings, inferMaxCombinedRating } from '../lib/mixedDoubles';
import { downloadMatchIcs } from '../lib/icsExport';
import { MixedLinesBadge } from './MixedLinesPanel';

interface NextMatchBannerProps {
  schedule: ParsedSchedule;
  match: MatchColumn;
  highlightedPlayer: PlayerRow | null;
}

function getGoogleMapsHref(location: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${location} Hawaii tennis`)}`;
}

function isRealLocation(location: string): boolean {
  return Boolean(location && !/^(tbd|n\/a|none|-)$/i.test(location.trim()));
}

export function NextMatchBanner({
  schedule,
  match,
  highlightedPlayer,
}: NextMatchBannerProps) {
  const summary = getMatchAvailabilitySummary(schedule.players, match.colIndex);
  const maxCombined = inferMaxCombinedRating(schedule.title);
  const pairingAnalysis = analyzeMatchPairings(schedule.players, match.colIndex, maxCombined);
  const myCell = highlightedPlayer ? highlightedPlayer.cells[match.colIndex] : null;
  const cleanOppPhone = match.oppCaptainPhone.replace(/[^\d+]/g, '');

  return (
    <section
      aria-label="Next Match Spotlight"
      className={`rounded-2xl border overflow-hidden shadow-sm ${
        match.hasScheduleChange
          ? 'bg-gradient-to-br from-amber-50/90 via-white to-white border-amber-300'
          : 'bg-gradient-to-br from-[#fff7f4] via-white to-white border-stone-200/90'
      }`}
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          {/* Left: Match Details */}
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#d94e34] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
                {match.isToday ? "Today's Match" : 'Next Up'}
              </span>

              {match.hasScheduleChange && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#fef08a] border border-amber-400/70 px-2.5 py-0.5 text-xs font-bold text-amber-950">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                  <span>Schedule Change ({match.changedFields.join(', ')})</span>
                </span>
              )}

              {highlightedPlayer && myCell && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                    myCell.status === 'unavailable'
                      ? 'bg-red-50 text-red-800 border-red-200'
                      : myCell.status === 'assigned'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : myCell.status === 'tentative'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-stone-100 text-stone-700 border-stone-200'
                  }`}
                >
                  <span>{highlightedPlayer.name}:</span>
                  <strong>
                    {myCell.status === 'unavailable'
                      ? `Unavailable (${myCell.label})`
                      : myCell.status === 'assigned'
                        ? myCell.label
                        : myCell.status === 'tentative'
                          ? `Tentative (${myCell.label})`
                          : 'Available'}
                  </strong>
                </span>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight tabular-nums">
                  {match.weekdayLabel ? `${match.weekdayLabel}, ${match.dateLabel}` : match.dateLabel}
                </h2>
                <span className="text-base sm:text-lg font-bold text-[#c84b31]">
                  {match.vsTeam ? `vs ${match.vsTeam}` : 'Opponent TBD'}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-700">
                <span
                  className={`inline-flex items-center gap-1.5 tabular-nums ${
                    match.changedFields.includes('Time')
                      ? 'bg-[#fef08a] text-amber-950 font-semibold px-2 py-0.5 rounded-md'
                      : ''
                  }`}
                >
                  <Clock className="h-4 w-4 text-stone-400 shrink-0" />
                  <span>{match.time || 'Time TBD'}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 ${
                    match.changedFields.includes('Location')
                      ? 'bg-[#fef08a] text-amber-950 font-semibold px-2 py-0.5 rounded-md'
                      : ''
                  }`}
                >
                  <MapPin className="h-4 w-4 text-stone-400 shrink-0" />
                  {isRealLocation(match.location) ? (
                    <a
                      href={getGoogleMapsHref(match.location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[#c84b31] underline decoration-stone-300 underline-offset-2 transition"
                    >
                      <span>{match.location}</span>
                      <ExternalLink className="h-3 w-3 text-stone-400" />
                    </a>
                  ) : (
                    <span>{match.location || 'Location TBD'}</span>
                  )}
                </span>

                {match.oppCaptainPhone && (
                  <a
                    href={`tel:${cleanOppPhone}`}
                    className="inline-flex items-center gap-1.5 text-stone-600 hover:text-[#c84b31] tabular-nums transition"
                  >
                    <Phone className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                    <span>Opp. Cpt: {match.oppCaptainPhone}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Right: Headcount + 7.0 Lines + Add to Calendar */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white border border-stone-200 px-3 py-2 text-xs">
              <Users className="h-4 w-4 text-stone-400 shrink-0" />
              <div className="flex items-center gap-1.5 tabular-nums">
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 text-rose-800 px-2 py-0.5 font-semibold">
                  W {summary.womenAvailable}/{summary.womenTotal}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 text-sky-800 px-2 py-0.5 font-semibold">
                  M {summary.menAvailable}/{summary.menTotal}
                </span>
                {!match.isBye && <MixedLinesBadge analysis={pairingAnalysis} />}
              </div>
            </div>

            {match.isoDate && (
              <button
                type="button"
                onClick={() => downloadMatchIcs(schedule, match)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white px-3.5 py-2.5 text-xs font-semibold shadow-sm transition cursor-pointer"
                title="Download .ics file for Apple Calendar, Outlook, or any calendar app"
              >
                <CalendarPlus className="h-4 w-4" />
                <span>Add to Calendar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
