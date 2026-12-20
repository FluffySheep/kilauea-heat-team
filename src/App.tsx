import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import {
  ScheduleApiError,
  fetchScheduleFromSheet,
  getAppsScriptUrl,
  getDemoPayload,
  getTeamBrandName,
  isDemoModeRequested,
} from './lib/api';
import { parseSchedulePayload } from './lib/sheetParser';
import type { MatchColumn, ParsedSchedule } from './types/schedule';
import { PasscodeGate } from './components/PasscodeGate';
import { HeaderBar } from './components/HeaderBar';
import { NextMatchBanner } from './components/NextMatchBanner';
import { PlayerFilterBar, type ViewMode } from './components/PlayerFilterBar';
import { MatchCardsView } from './components/MatchCardsView';
import { ScheduleMatrixView } from './components/ScheduleMatrixView';
import { RosterView } from './components/RosterView';
import { MatchDetailModal } from './components/MatchDetailModal';

const STORAGE_PASSCODE_KEY = 'kh_team_passcode';
const STORAGE_PLAYER_KEY = 'kh_selected_player_name';

function getDefaultViewMode(): ViewMode {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 'cards';
  }
  return 'matrix';
}

export function App() {
  const isConfigured = Boolean(getAppsScriptUrl());
  const brandName = getTeamBrandName();

  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => isDemoModeRequested());
  const [activePasscode, setActivePasscode] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_PASSCODE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [schedule, setSchedule] = useState<ParsedSchedule | null>(() => {
    if (isDemoModeRequested()) {
      return parseSchedulePayload(getDemoPayload());
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    return !isDemoModeRequested() && isConfigured && Boolean(activePasscode);
  });
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>(getDefaultViewMode);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');
  const [activeModalMatch, setActiveModalMatch] = useState<MatchColumn | null>(null);

  // Restore saved player preference by name once schedule loads
  const restorePlayerSelection = useCallback((parsed: ParsedSchedule) => {
    try {
      const savedName = localStorage.getItem(STORAGE_PLAYER_KEY);
      if (!savedName) return;
      const match = parsed.players.find(
        (p) => p.name.toLowerCase() === savedName.toLowerCase()
      );
      if (match) {
        setSelectedPlayerId(match.id);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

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
        const parsed = parseSchedulePayload(raw);
        setSchedule(parsed);
        setActivePasscode(code.trim());
        setIsDemoMode(false);
        setErrorMessage(null);
        setRefreshError(null);
        restorePlayerSelection(parsed);

        try {
          if (remember) {
            localStorage.setItem(STORAGE_PASSCODE_KEY, code.trim());
          } else {
            localStorage.removeItem(STORAGE_PASSCODE_KEY);
          }
        } catch {
          // Ignore storage access errors
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to load the team schedule.';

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
    [restorePlayerSelection]
  );

  // Auto-unlock on page load if a remembered passcode exists
  useEffect(() => {
    if (isDemoMode || !isConfigured || !activePasscode || schedule) return;
    void loadWithPasscode(activePasscode, true, false);
  }, [isDemoMode, isConfigured, activePasscode, schedule, loadWithPasscode]);

  const handleSelectPlayer = (playerId: string) => {
    setSelectedPlayerId(playerId);
    try {
      const player = schedule?.players.find((p) => p.id === playerId);
      if (player) {
        localStorage.setItem(STORAGE_PLAYER_KEY, player.name);
      } else {
        localStorage.removeItem(STORAGE_PLAYER_KEY);
      }
    } catch {
      // Ignore
    }
  };

  const handleEnterDemo = () => {
    const parsed = parseSchedulePayload(getDemoPayload());
    setIsDemoMode(true);
    setSchedule(parsed);
    setErrorMessage(null);
    setRefreshError(null);
  };

  const handleRefresh = () => {
    if (isDemoMode) {
      setIsRefreshing(true);
      setTimeout(() => {
        setSchedule(parseSchedulePayload(getDemoPayload()));
        setIsRefreshing(false);
      }, 250);
      return;
    }
    if (activePasscode) {
      const remember = Boolean(localStorage.getItem(STORAGE_PASSCODE_KEY));
      void loadWithPasscode(activePasscode, remember, true);
    }
  };

  const handleLock = () => {
    try {
      localStorage.removeItem(STORAGE_PASSCODE_KEY);
    } catch {
      // Ignore
    }
    setActivePasscode('');
    setSchedule(null);
    setIsDemoMode(false);
    setErrorMessage(null);
    setRefreshError(null);
    setActiveModalMatch(null);
    if (typeof window !== 'undefined' && window.location.search.includes('demo=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('demo');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const nextMatch = useMemo(() => {
    if (!schedule) return null;
    return schedule.matches.find((m) => m.isNext) || null;
  }, [schedule]);

  const highlightedPlayer = useMemo(() => {
    if (!schedule || !selectedPlayerId) return null;
    return schedule.players.find((p) => p.id === selectedPlayerId) || null;
  }, [schedule, selectedPlayerId]);

  // Initial auto-unlock spinner
  if (!schedule && isLoading && activePasscode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#fafaf9] text-stone-600 px-4">
        <Loader2 className="h-7 w-7 animate-spin text-[#d94e34]" />
        <p className="text-sm font-semibold">Loading live team schedule…</p>
      </div>
    );
  }

  // Passcode Lock Screen
  if (!schedule) {
    return (
      <PasscodeGate
        brandName={brandName}
        isConfigured={isConfigured}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onUnlock={(code, remember) => void loadWithPasscode(code, remember, false)}
        onEnterDemo={handleEnterDemo}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf9]">
      <HeaderBar
        schedule={schedule}
        isDemoMode={isDemoMode}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
        onLock={handleLock}
      />

      <PlayerFilterBar
        viewMode={viewMode}
        onChangeView={setViewMode}
        players={schedule.players}
        selectedPlayerId={selectedPlayerId}
        onSelectPlayer={handleSelectPlayer}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        {refreshError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-800"
          >
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            <span>{refreshError}</span>
          </div>
        )}

        {nextMatch && (
          <NextMatchBanner
            schedule={schedule}
            match={nextMatch}
            highlightedPlayer={highlightedPlayer}
          />
        )}

        {viewMode === 'cards' && (
          <MatchCardsView schedule={schedule} highlightedPlayerId={selectedPlayerId} />
        )}

        {viewMode === 'matrix' && (
          <ScheduleMatrixView
            schedule={schedule}
            highlightedPlayerId={selectedPlayerId}
            onSelectMatch={(match) => setActiveModalMatch(match)}
          />
        )}

        {viewMode === 'roster' && (
          <RosterView
            schedule={schedule}
            highlightedPlayerId={selectedPlayerId}
            onHighlightPlayer={handleSelectPlayer}
          />
        )}
      </main>

      <footer className="border-t border-stone-200/80 bg-white py-4 px-4 text-center text-xs text-stone-400">
        Read-only schedule portal • Live data synced from the team Schedule sheet • No Google account required
      </footer>

      <MatchDetailModal
        schedule={schedule}
        match={activeModalMatch}
        onClose={() => setActiveModalMatch(null)}
      />
    </div>
  );
}

export default App;
