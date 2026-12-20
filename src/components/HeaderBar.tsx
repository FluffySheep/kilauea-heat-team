import { Flame, Lock, MessageSquare, Phone, RefreshCw, Sparkles } from 'lucide-react';
import type { ParsedSchedule } from '../types/schedule';

interface HeaderBarProps {
  schedule: ParsedSchedule;
  isDemoMode: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onLock: () => void;
}

function formatSyncedTime(iso: string, timeZone: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return 'Just now';
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(dt);
  } catch {
    return 'Just now';
  }
}

function sanitizePhoneHref(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function HeaderBar({
  schedule,
  isDemoMode,
  isRefreshing,
  onRefresh,
  onLock,
}: HeaderBarProps) {
  const cleanPhone = sanitizePhoneHref(schedule.captainPhone);

  return (
    <header className="bg-white border-b border-stone-200/90">
      <div className="h-1.5 bg-gradient-to-r from-[#d94e34] via-[#e87042] to-[#f59e0b]" />

      {isDemoMode && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span>
                Demo Preview Mode — displaying synthetic sample data (no real roster or phone numbers).
              </span>
            </div>
            <button
              type="button"
              onClick={onLock}
              className="font-semibold underline underline-offset-2 hover:text-amber-950 cursor-pointer"
            >
              Return to Passcode Screen
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Title & Team Identity */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#d94e34] to-[#b83b24] text-white flex items-center justify-center shadow-sm shadow-[#d94e34]/20 shrink-0">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold text-stone-900 tracking-tight leading-tight">
                  {schedule.title}
                </h1>
                <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-600">
                  {schedule.sheetName}
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-1 tabular-nums">
                Synced {formatSyncedTime(schedule.updatedAt, schedule.timeZone)} (HST) •{' '}
                {schedule.matches.length} weeks • {schedule.players.length} players
              </p>
            </div>
          </div>

          {/* Captain Quick Contact + Refresh / Lock Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {schedule.captainName && (
              <div className="flex items-center gap-2.5 rounded-xl bg-stone-50 border border-stone-200/90 px-3 py-2">
                <div className="leading-tight">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">
                    Captain
                  </p>
                  <p className="text-sm font-bold text-stone-900">{schedule.captainName}</p>
                </div>
                {cleanPhone && (
                  <div className="flex items-center gap-1.5 pl-2 border-l border-stone-200">
                    <a
                      href={`tel:${cleanPhone}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-stone-200 hover:border-[#d94e34] hover:text-[#c84b31] px-2.5 py-1.5 text-xs font-semibold text-stone-700 tabular-nums transition"
                      title={`Call ${schedule.captainName}`}
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>{schedule.captainPhone}</span>
                    </a>
                    <a
                      href={`sms:${cleanPhone}`}
                      className="inline-flex items-center justify-center rounded-lg bg-white border border-stone-200 hover:border-[#d94e34] hover:text-[#c84b31] p-1.5 text-stone-600 transition"
                      title={`Text ${schedule.captainName}`}
                      aria-label={`Text ${schedule.captainName}`}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 transition disabled:opacity-60 cursor-pointer"
                title="Refresh live data from Google Sheets"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#d94e34]' : ''}`} />
                <span>{isRefreshing ? 'Syncing…' : 'Refresh'}</span>
              </button>
              <button
                type="button"
                onClick={onLock}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 hover:text-stone-900 px-3 py-2 text-xs font-semibold text-stone-500 transition cursor-pointer"
                title="Lock schedule on this device"
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lock</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
