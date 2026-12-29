import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AlertCircle,
  CalendarDays,
  CircleDot,
  ClipboardCheck,
  Grid3X3,
  List,
  Loader2,
  Lock,
  RefreshCw,
} from 'lucide-react';
import {
  ScheduleApiError,
  fetchScheduleFromSheet,
  getAppsScriptUrl,
  getTeamBrandName,
} from './lib/api';
import { parseSchedulePayload } from './lib/sheetParser';
import { getUpcomingMatches } from './lib/matchDayExport';
import { downloadMatchDayPng } from './lib/matchDayPng';
import type { ParsedSchedule } from './types/schedule';
import { PasscodeGate } from './components/PasscodeGate';
import { ScheduleTable } from './components/ScheduleTable';
import { MatchList } from './components/MatchList';
import { WaiversTable } from './components/WaiversTable';
import { BallsTracker } from './components/BallsTracker';
import { MatchDayPrintSheet } from './components/MatchDayPrintSheet';
import { PrintMenu } from './components/PrintMenu';

const STORAGE_PASSCODE_KEY = 'kh_team_passcode';
type ActiveTab = 'schedule' | 'waivers' | 'balls';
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
  const [printMode, setPrintMode] = useState<'full' | 'full-list' | 'next-match'>('full');
  const [printWeeks, setPrintWeeks] = useState<number>(1);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);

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

  useEffect(() => {
    if (printMode === 'full') return;
    const handleAfterPrint = () => setPrintMode('full');
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, [printMode]);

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

  const printedDate = new Intl.DateTimeFormat('en-US', {
    timeZone: schedule.timeZone,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const upcomingMatches = getUpcomingMatches(schedule);
  const effectivePrintWeeks =
    upcomingMatches.length > 0
      ? Math.min(Math.max(1, printWeeks), upcomingMatches.length)
      : 1;
  const selectedPrintMatches = upcomingMatches.slice(0, effectivePrintWeeks);

  const handlePrintFull = () => {
    flushSync(() => setPrintMode('full'));
    window.print();
  };

  const handlePrintFullList = () => {
    flushSync(() => setPrintMode('full-list'));
    window.print();
  };

  const handlePrintNextMatch = () => {
    if (selectedPrintMatches.length === 0) return;
    flushSync(() => setPrintMode('next-match'));
    window.print();
  };

  const handleDownloadNextMatchPng = async () => {
    if (selectedPrintMatches.length === 0 || isExportingPng) return;
    setIsExportingPng(true);
    setRefreshError(null);
    try {
      await downloadMatchDayPng(schedule, selectedPrintMatches, printedDate);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to export match-day PNG.';
      setRefreshError(msg);
    } finally {
      setIsExportingPng(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafaf9] text-stone-900 print:min-h-0 print:bg-white">
      {printMode === 'next-match' && (
        <style data-testid="print-portrait-page-style">
          {'@page { size: portrait; margin: 0.35in; }'}
        </style>
      )}
      <header className="bg-white border-b border-stone-200 print:border-stone-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 print:px-0 print:py-1.5 flex flex-col sm:flex-row sm:items-center sm:justify-between print:flex-row print:items-baseline print:justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl print:text-sm font-extrabold tracking-tight text-stone-900">
              {schedule.title}
            </h1>
            {schedule.captainName && (
              <p className="text-xs text-stone-500 mt-0.5 tabular-nums print:text-[10px] print:text-stone-700">
                Captain:{' '}
                <span className="font-semibold text-stone-700 print:text-stone-900">
                  {schedule.captainName}
                </span>
              </p>
            )}
          </div>

          <p className="hidden print:block text-[9.5px] text-stone-500 tabular-nums">
            Printed {printedDate}
          </p>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {/* Top Tabs: Schedule | Team Checklist */}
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
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>Team Checklist</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'balls'}
                onClick={() => setActiveTab('balls')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition cursor-pointer ${
                  activeTab === 'balls' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                <CircleDot className="h-3.5 w-3.5" />
                <span>Balls</span>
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

            <PrintMenu
              upcomingMatches={upcomingMatches}
              selectedWeeks={effectivePrintWeeks}
              onChangeWeeks={setPrintWeeks}
              isExportingPng={isExportingPng}
              onPrintFull={handlePrintFull}
              onPrintFullList={handlePrintFullList}
              onPrintNextMatch={handlePrintNextMatch}
              onDownloadNextMatchPng={() => void handleDownloadNextMatchPng()}
            />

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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4 print:max-w-none print:px-0 print:py-1.5 print:space-y-2.5">
        {refreshError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 print:hidden"
          >
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            <span>{refreshError}</span>
          </div>
        )}

        <div
          data-testid="print-schedule-section"
          className={
            printMode === 'full'
              ? activeTab === 'schedule' && viewMode === 'grid'
                ? 'block'
                : 'hidden print:block'
              : activeTab === 'schedule' && viewMode === 'grid'
                ? 'block print:hidden'
                : 'hidden'
          }
        >
          <ScheduleTable schedule={schedule} />
        </div>

        {((activeTab === 'schedule' && viewMode === 'list') || printMode === 'full-list') && (
          <div
            data-testid="print-list-section"
            className={
              printMode === 'full-list'
                ? activeTab === 'schedule' && viewMode === 'list'
                  ? 'block'
                  : 'hidden print:block'
                : 'block print:hidden'
            }
          >
            <MatchList schedule={schedule} />
          </div>
        )}

        {(activeTab === 'waivers' || schedule.waivers.length > 0) && (
          <div
            data-testid="print-waivers-section"
            className={
              printMode === 'next-match'
                ? activeTab === 'waivers'
                  ? 'block print:hidden'
                  : 'hidden'
                : activeTab === 'waivers'
                  ? 'block print:break-inside-avoid'
                  : 'hidden print:block print:break-inside-avoid'
            }
          >
            <WaiversTable schedule={schedule} />
          </div>
        )}

        {activeTab === 'balls' && (
          <div className="print:hidden">
            <BallsTracker schedule={schedule} />
          </div>
        )}

        {printMode === 'next-match' && selectedPrintMatches.length > 0 && (
          <div data-testid="print-match-day-section" className="hidden print:block">
            <MatchDayPrintSheet schedule={schedule} matches={selectedPrintMatches} />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
