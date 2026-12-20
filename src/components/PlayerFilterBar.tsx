import { CalendarDays, CheckCircle2, Grid3X3, UserCheck, Users, X, XCircle } from 'lucide-react';
import type { PlayerRow } from '../types/schedule';

export type ViewMode = 'cards' | 'matrix' | 'roster';

interface PlayerFilterBarProps {
  viewMode: ViewMode;
  onChangeView: (view: ViewMode) => void;
  players: PlayerRow[];
  selectedPlayerId: string;
  onSelectPlayer: (playerId: string) => void;
}

export function PlayerFilterBar({
  viewMode,
  onChangeView,
  players,
  selectedPlayerId,
  onSelectPlayer,
}: PlayerFilterBarProps) {
  const women = players.filter((p) => p.group === 'women');
  const men = players.filter((p) => p.group === 'men');
  const other = players.filter((p) => p.group === 'other');
  const selectedPlayer = players.find((p) => p.id === selectedPlayerId) || null;

  const unavailableCount = selectedPlayer
    ? Object.values(selectedPlayer.cells).filter((c) => c.status === 'unavailable').length
    : 0;
  const assignedCount = selectedPlayer
    ? Object.values(selectedPlayer.cells).filter((c) => c.status === 'assigned').length
    : 0;

  return (
    <div className="sticky top-0 z-30 bg-[#fafaf9]/95 backdrop-blur-md border-b border-stone-200/80 py-3">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* View Tabs */}
          <div
            role="tablist"
            aria-label="Schedule Views"
            className="inline-flex rounded-xl bg-stone-200/70 p-1 self-start w-full sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'cards'}
              onClick={() => onChangeView('cards')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              <span>Matches</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'matrix'}
              onClick={() => onChangeView('matrix')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                viewMode === 'matrix'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span>Schedule Grid</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'roster'}
              onClick={() => onChangeView('roster')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                viewMode === 'roster'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Roster & Waivers</span>
            </button>
          </div>

          {/* Personal Filter ("Find My Schedule") */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="player-highlight-select"
              className="text-xs font-semibold text-stone-500 whitespace-nowrap flex items-center gap-1"
            >
              <UserCheck className="h-3.5 w-3.5 text-stone-400" />
              <span>Highlight:</span>
            </label>
            <div className="relative flex-1 sm:flex-none">
              <select
                id="player-highlight-select"
                value={selectedPlayerId}
                onChange={(e) => onSelectPlayer(e.target.value)}
                className="w-full sm:w-52 rounded-xl border border-stone-200 bg-white pl-3 pr-8 py-2 text-xs font-semibold text-stone-800 focus:border-[#d94e34] focus:ring-2 focus:ring-[#d94e34]/20 focus:outline-none cursor-pointer"
              >
                <option value="">All Players</option>
                {women.length > 0 && (
                  <optgroup label="Women">
                    {women.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.rank})
                      </option>
                    ))}
                  </optgroup>
                )}
                {men.length > 0 && (
                  <optgroup label="Men">
                    {men.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.rank})
                      </option>
                    ))}
                  </optgroup>
                )}
                {other.length > 0 && (
                  <optgroup label="Roster">
                    {other.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.rank})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
            {selectedPlayerId && (
              <button
                type="button"
                onClick={() => onSelectPlayer('')}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/70 transition cursor-pointer"
                aria-label="Clear player highlight"
                title="Clear player highlight"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Compact personal summary strip when a teammate selects their own name */}
        {selectedPlayer && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-[#d94e34]/30 px-3.5 py-2 text-xs shadow-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-bold text-stone-900">{selectedPlayer.name}</span>
              {selectedPlayer.rank && (
                <span className="rounded-md bg-stone-100 px-2 py-0.5 font-semibold text-stone-700 tabular-nums">
                  NTRP {selectedPlayer.rank}
                </span>
              )}
              {selectedPlayer.waiverStatus === 'signed' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Waiver Signed
                </span>
              )}
              {selectedPlayer.waiverStatus === 'missing' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 font-semibold text-red-700">
                  <XCircle className="h-3.5 w-3.5" />
                  Waiver Pending — please submit to captain
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-stone-600 tabular-nums">
              {assignedCount > 0 && (
                <span>
                  <strong className="text-emerald-700">{assignedCount}</strong> assigned
                </span>
              )}
              <span>
                <strong className="text-stone-900">{unavailableCount}</strong> marked unavailable (X)
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
