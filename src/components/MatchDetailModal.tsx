import { useEffect } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  X,
} from 'lucide-react';
import type { MatchColumn, ParsedSchedule } from '../types/schedule';
import { getMatchAvailabilitySummary } from '../lib/sheetParser';
import { analyzeMatchPairings, inferMaxCombinedRating } from '../lib/mixedDoubles';
import { downloadMatchIcs } from '../lib/icsExport';
import { MixedLinesPanel } from './MixedLinesPanel';

interface MatchDetailModalProps {
  schedule: ParsedSchedule;
  match: MatchColumn | null;
  onClose: () => void;
}

function isRealLocation(location: string): boolean {
  return Boolean(location && !/^(tbd|n\/a|none|-)$/i.test(location.trim()));
}

function getGoogleMapsHref(location: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${location} Hawaii tennis`)}`;
}

export function MatchDetailModal({ schedule, match, onClose }: MatchDetailModalProps) {
  useEffect(() => {
    if (!match) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [match, onClose]);

  if (!match) return null;

  const summary = getMatchAvailabilitySummary(schedule.players, match.colIndex);
  const maxCombined = inferMaxCombinedRating(schedule.title);
  const pairingAnalysis = analyzeMatchPairings(schedule.players, match.colIndex, maxCombined);
  const women = schedule.players.filter((p) => p.group === 'women');
  const men = schedule.players.filter((p) => p.group === 'men');
  const cleanOppPhone = match.oppCaptainPhone.replace(/[^\d+]/g, '');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Match details for ${match.dateLabel}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-stone-200 bg-stone-50">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#c84b31]">
              {match.weekdayLabel ? `${match.weekdayLabel}, ${match.dateLabel}` : match.dateLabel}
            </p>
            <h2 className="text-lg font-extrabold text-stone-900 mt-0.5">
              {match.isBye ? 'BYE Week' : match.vsTeam ? `vs ${match.vsTeam}` : 'Opponent TBD'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close match details"
            className="rounded-lg p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-200/70 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {match.hasScheduleChange && (
            <div className="rounded-xl bg-[#fef08a] border border-amber-400 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
              <span>Yellow highlight on sheet — Schedule Change ({match.changedFields.join(', ')})</span>
            </div>
          )}

          {!match.isBye && (
            <div className="space-y-2.5 text-sm text-stone-700">
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-stone-400 shrink-0" />
                <span className="tabular-nums font-medium">{match.time || 'Time TBD'}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-stone-400 shrink-0" />
                {isRealLocation(match.location) ? (
                  <a
                    href={getGoogleMapsHref(match.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#c84b31] hover:underline"
                  >
                    <span>{match.location}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <span>{match.location || 'Location TBD'}</span>
                )}
              </div>

              {match.oppCaptainPhone && (
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-stone-400 shrink-0" />
                  <a
                    href={`tel:${cleanOppPhone}`}
                    className="font-medium text-stone-800 hover:text-[#c84b31] hover:underline tabular-nums"
                  >
                    Opponent Captain: {match.oppCaptainPhone}
                  </a>
                </div>
              )}
            </div>
          )}

          {!match.isBye && <MixedLinesPanel analysis={pairingAnalysis} />}

          {/* Availability Summary */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl border border-rose-200/80 overflow-hidden">
              <div className="bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-900 flex justify-between">
                <span>Women</span>
                <span className="tabular-nums">
                  {summary.womenAvailable}/{summary.womenTotal} avail
                </span>
              </div>
              <ul className="divide-y divide-stone-100 text-xs">
                {women.map((p) => {
                  const cell = p.cells[match.colIndex];
                  return (
                    <li key={p.id} className="px-3 py-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-stone-800 font-medium">{p.name}</span>
                      <span
                        className={`font-bold shrink-0 ${
                          cell?.status === 'unavailable'
                            ? 'text-red-600'
                            : cell?.status === 'assigned'
                              ? 'text-emerald-700'
                              : cell?.status === 'tentative'
                                ? 'text-amber-700'
                                : 'text-stone-400 font-normal'
                        }`}
                      >
                        {cell?.label || 'Avail'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="rounded-xl border border-sky-200/80 overflow-hidden">
              <div className="bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-900 flex justify-between">
                <span>Men</span>
                <span className="tabular-nums">
                  {summary.menAvailable}/{summary.menTotal} avail
                </span>
              </div>
              <ul className="divide-y divide-stone-100 text-xs">
                {men.map((p) => {
                  const cell = p.cells[match.colIndex];
                  return (
                    <li key={p.id} className="px-3 py-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-stone-800 font-medium">{p.name}</span>
                      <span
                        className={`font-bold shrink-0 ${
                          cell?.status === 'unavailable'
                            ? 'text-red-600'
                            : cell?.status === 'assigned'
                              ? 'text-emerald-700'
                              : cell?.status === 'tentative'
                                ? 'text-amber-700'
                                : 'text-stone-400 font-normal'
                        }`}
                      >
                        {cell?.label || 'Avail'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-2.5">
          {match.isoDate && !match.isBye && (
            <button
              type="button"
              onClick={() => downloadMatchIcs(schedule, match)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white px-4 py-2 text-xs font-semibold transition cursor-pointer"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Add to Calendar (.ics)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 bg-white hover:bg-stone-100 px-4 py-2 text-xs font-semibold text-stone-700 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
