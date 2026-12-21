import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  FileCheck2,
  Grid3X3,
  List,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  Swords,
} from 'lucide-react';
import {
  ScheduleApiError,
  fetchScheduleFromSheet,
  getAppsScriptUrl,
  getTeamBrandName,
} from './lib/api';
import { parseSchedulePayload } from './lib/sheetParser';
import type { ParsedSchedule } from './types/schedule';
import { PasscodeGate } from './components/PasscodeGate';
import { ScheduleTable } from './components/ScheduleTable';
import { MatchList } from './components/MatchList';
import { WaiversTable } from './components/WaiversTable';
import { MatchupsView } from './components/MatchupsView';

const STORAGE_PASSCODE_KEY = 'kh_team_passcode';
type ActiveTab = 'schedule' | 'waivers' | 'matchups';
type ScheduleViewMode = 'grid' | 'list';

function getDefaultView(): ScheduleViewMode {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 'list';
  }
  return 'grid';
}

export function App() {
  const isConfigured = Boolean(getAppsScriptUrl());
  const brandName = getTeamBrandName();

  const [activePasscode, setActivePasscode] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_PASSCODE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [schedule, setSchedule] = useState<ParsedSchedule | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => isConfigured && Boolean(activePasscode)
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('schedule');
  const [viewMode, setViewMode] = useState<ScheduleViewMode>(getDefaultView);

  const loadWithPasscode = useCallback(
    async (code: string, remember: boolean, isRefreshAction = false) => {
      if (isRefreshAction) {
        setIsRefreshing(true);
        setRefreshError(null);
      } else {
        setIsLoading(true);
        setErrorMessage(null);
      }

      try {
        const raw = await fetchScheduleFromSheet(code);
        setSchedule(parseSchedulePayload(raw));
        setActivePasscode(code.trim());
        setErrorMessage(null);
        setRefreshError(null);

        try {
          if (remember) {
            localStorage.setItem(STORAGE_PASSCODE_KEY, code.trim());
          } else {
            localStorage.removeItem(STORAGE_PASSCODE_KEY);
          }
        } catch {
          // Ignore storage errors
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load the team schedule.';
        if (err instanceof ScheduleApiError && err.code === 'INVALID_PASSCODE') {
          try {
            localStorage.removeItem(STORAGE_PASSCODE_KEY);
          } catch {
            // Ignore
          }
          setActivePasscode('');
          setSchedule(null);
          setErrorMessage(msg);
        } else if (isRefreshAction) {
          setRefreshError(msg);
        } else {
          setErrorMessage(msg);
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!isConfigured || !activePasscode || schedule) return;
    void loadWithPasscode(activePasscode, true, false);
  }, [isConfigured, activePasscode, schedule, loadWithPasscode]);

  const handleRefresh = () => {
    if (!activePasscode) return;
    const remember = Boolean(localStorage.getItem(STORAGE_PASSCODE_KEY));
    void loadWithPasscode(activePasscode, remember, true);
  };

  const handleLock = () => {
    try {
      localStorage.removeItem(STORAGE_PASSCODE_KEY);
    } catch {
      // Ignore
    }
    setActivePasscode('');
    setSchedule(null);
    setErrorMessage(null);
    setRefreshError(null);
  };

  if (!schedule && isLoading && activePasscode) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 bg-[#fafaf9] text-stone-600 text-sm">
        <Loader2 className="h-5 w-5 animate-spin text-[#d94e34]" />
        <span>Loading schedule…</span>
      </div>
    );
  }

  if (!schedule) {
    return (
      <PasscodeGate
        brandName={brandName}
        isConfigured={isConfigured}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onUnlock={(code, remember) => void loadWithPasscode(code, remember, false)}
      />
    );
  }

  const cleanCaptainPhone = schedule.captainPhone.replace(/[^\d+]/g, '');
  const printedDate = new Intl.DateTimeFormat('en-US', {
    timeZone: schedule.timeZone,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="min-h-screen bg-[#fafaf9] text-stone-900 print:min-h-0 print:bg-white">
      <header className="bg-white border-b border-stone-200 print:border-stone-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 print:px-0 print:py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl print:text-base font-extrabold tracking-tight text-stone-900">
              {schedule.title}
              {activeTab === 'waivers' && (
                <span className="hidden print:inline font-semibold text-stone-600"> — Waivers</span>
              )}
              {activeTab === 'matchups' && (
                <span className="hidden print:inline font-semibold text-stone-600">
                  {' '}
                  — Team Matchups
                </span>
              )}
            </h1>
            {schedule.captainName && (
              <p className="text-xs text-stone-500 mt-0.5 tabular-nums print:text-stone-700">
                Captain:{' '}
                <span className="font-semibold text-stone-700 print:text-stone-900">
                  {schedule.captainName}
                </span>
                {cleanCaptainPhone && (
                  <>
                    {' · '}
                    <a
                      href={`tel:${cleanCaptainPhone}`}
                      className="font-semibold text-[#c84b31] hover:underline print:text-stone-900 print:no-underline"
                    >
                      {schedule.captainPhone}
                    </a>
                  </>
                )}
              </p>
            )}
          </div>

          <p className="hidden print:block text-[10px] text-stone-500 tabular-nums">
            Printed {printedDate}
          </p>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {/* Top Tabs: Schedule | Waivers */}
            <div
              role="tablist"
              aria-label="Sheet tabs"
              className="inline-flex rounded-lg bg-stone-100 p-0.5 text-xs font-semibold"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'schedule'}
                onClick={() => setActiveTab('schedule')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition cursor-pointer ${
                  activeTab === 'schedule' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Schedule</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'waivers'}
                onClick={() => setActiveTab('waivers')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition cursor-pointer ${
                  activeTab === 'waivers' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                <span>Waivers</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'matchups'}
                onClick={() => setActiveTab('matchups')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition cursor-pointer ${
                  activeTab === 'matchups' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                <Swords className="h-3.5 w-3.5" />
                <span>Matchups</span>
              </button>
            </div>

            {/* Grid | List switcher (Schedule tab only) */}
            {activeTab === 'schedule' && (
              <div className="inline-flex rounded-lg bg-stone-100 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 transition cursor-pointer ${
                    viewMode === 'grid' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                  }`}
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 transition cursor-pointer ${
                    viewMode === 'list' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>List</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 cursor-pointer"
              title="Print"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-500 cursor-pointer"
              title="Lock"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4 print:max-w-none print:px-0 print:py-2">
        {refreshError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 print:hidden"
          >
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            <span>{refreshError}</span>
          </div>
        )}

        {activeTab === 'schedule' ? (
          <>
            <div className={viewMode === 'grid' ? 'block' : 'hidden print:block'}>
              <ScheduleTable schedule={schedule} />
            </div>

            {viewMode === 'list' && (
              <div className="print:hidden">
                <MatchList schedule={schedule} />
              </div>
            )}
          </>
        ) : activeTab === 'waivers' ? (
          <WaiversTable schedule={schedule} />
        ) : (
          <MatchupsView schedule={schedule} />
        )}
      </main>
    </div>
  );
}

export default App;
