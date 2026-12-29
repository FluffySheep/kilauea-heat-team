import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileText,
  Grid3X3,
  Image,
  List,
  Loader2,
  Printer,
} from 'lucide-react';
import type { MatchColumn } from '../types/schedule';

interface PrintMenuProps {
  upcomingMatches: MatchColumn[];
  selectedWeeks: number;
  onChangeWeeks: (weeks: number) => void;
  isExportingPng: boolean;
  onPrintFull: () => void;
  onPrintFullList: () => void;
  onPrintNextMatch: () => void;
  onDownloadNextMatchPng: () => void;
}

function formatSelectionSubtitle(selectedMatches: MatchColumn[]): string {
  if (selectedMatches.length === 0) return 'No upcoming match scheduled';
  if (selectedMatches.length === 1) {
    const match = selectedMatches[0];
    const datePart = match.weekdayLabel
      ? `${match.weekdayLabel}, ${match.dateLabel}`
      : match.dateLabel;
    const oppPart = match.isBye
      ? 'BYE'
      : match.vsTeam
        ? `vs ${match.vsTeam}`
        : 'Opponent TBD';
    const venueTag =
      !match.isBye && match.venueType === 'home'
        ? ' (Home)'
        : !match.isBye && match.venueType === 'away'
          ? ' (Away)'
          : '';
    return `${datePart} · ${oppPart}${venueTag}`;
  }
  const first = selectedMatches[0];
  const last = selectedMatches[selectedMatches.length - 1];
  return `${first.dateLabel} – ${last.dateLabel} · ${selectedMatches.length} matches`;
}

export function PrintMenu({
  upcomingMatches,
  selectedWeeks,
  onChangeWeeks,
  isExportingPng,
  onPrintFull,
  onPrintFullList,
  onPrintNextMatch,
  onDownloadNextMatchPng,
}: PrintMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const maxWeeks = upcomingMatches.length;
  const effectiveWeeks =
    maxWeeks > 0 ? Math.min(Math.max(1, selectedWeeks), maxWeeks) : 0;
  const selectedMatches = upcomingMatches.slice(0, effectiveWeeks);
  const subtitle = formatSelectionSubtitle(selectedMatches);
  const nextMatchDisabled = maxWeeks === 0;
  const heading =
    effectiveWeeks > 1
      ? `Next ${effectiveWeeks} Weeks & Balls`
      : 'Next Match & Balls';

  const presetValues = [1, 2, 4].filter((n) => n < maxWeeks);

  const handleWeeksInputChange = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    onChangeWeeks(Math.min(maxWeeks, Math.max(1, parsed)));
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 cursor-pointer"
        title="Print or export PNG / PDF"
      >
        {isExportingPng ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Printer className="h-3.5 w-3.5" />
        )}
        <span>Print</span>
        <ChevronDown className="h-3 w-3 text-stone-400" />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Print and export options"
          className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-stone-200 bg-white shadow-lg py-1.5 z-40"
        >
          <div className="px-3 py-1.5 space-y-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                {heading}
              </p>
              <p className="text-[11px] font-medium text-stone-700 truncate tabular-nums">
                {subtitle}
              </p>
            </div>

            {maxWeeks > 0 && (
              <div className="rounded-lg bg-stone-50 border border-stone-200/80 px-2 py-1.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-stone-600">
                    Weeks
                  </span>
                  <div className="inline-flex items-center rounded-md border border-stone-200 bg-white overflow-hidden">
                    <button
                      type="button"
                      aria-label="Decrease weeks"
                      disabled={effectiveWeeks <= 1}
                      onClick={() => onChangeWeeks(Math.max(1, effectiveWeeks - 1))}
                      className="px-2 py-0.5 text-xs font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={maxWeeks}
                      value={effectiveWeeks}
                      aria-label="Number of weeks"
                      onChange={(e) => handleWeeksInputChange(e.target.value)}
                      className="w-10 border-x border-stone-200 py-0.5 text-center text-xs font-semibold text-stone-900 tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase weeks"
                      disabled={effectiveWeeks >= maxWeeks}
                      onClick={() =>
                        onChangeWeeks(Math.min(maxWeeks, effectiveWeeks + 1))
                      }
                      className="px-2 py-0.5 text-xs font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {maxWeeks > 1 && (
                  <div className="flex flex-wrap items-center gap-1">
                    {presetValues.map((n) => {
                      const active = effectiveWeeks === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChangeWeeks(n)}
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer tabular-nums border ${
                            active
                              ? 'bg-stone-900 text-white border-stone-900'
                              : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                          }`}
                        >
                          {n === 1 ? '1 wk' : `${n} wks`}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      aria-pressed={effectiveWeeks === maxWeeks}
                      onClick={() => onChangeWeeks(maxWeeks)}
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer tabular-nums border ${
                        effectiveWeeks === maxWeeks
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      All ({maxWeeks})
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            role="menuitem"
            disabled={nextMatchDisabled || isExportingPng}
            onClick={() => {
              setIsOpen(false);
              onDownloadNextMatchPng();
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
              {isExportingPng ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Image className="h-3.5 w-3.5" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-stone-900">
                Download PNG
              </span>
              <span className="block text-[11px] text-stone-500">
                {effectiveWeeks > 1
                  ? `${effectiveWeeks}-week lineup & balls left`
                  : 'Lineup, who uses balls & balls left'}
              </span>
            </span>
            <Download className="h-3.5 w-3.5 text-stone-400 shrink-0" />
          </button>

          <button
            type="button"
            role="menuitem"
            disabled={nextMatchDisabled}
            onClick={() => {
              setIsOpen(false);
              onPrintNextMatch();
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-700 shrink-0">
              <FileText className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-stone-900">
                Print / Save PDF
              </span>
              <span className="block text-[11px] text-stone-500">
                {effectiveWeeks > 1
                  ? `Portrait ${effectiveWeeks}-week lineup & balls left`
                  : 'Portrait lineup, who uses balls & balls left'}
              </span>
            </span>
          </button>

          <div className="my-1.5 border-t border-stone-100" role="separator" />

          <div className="px-3 py-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Full Season
            </p>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onPrintFull();
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-stone-50 cursor-pointer"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-700 shrink-0">
              <Grid3X3 className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-stone-900">
                Full Schedule &amp; Checklist
              </span>
              <span className="block text-[11px] text-stone-500">
                Grid matrix + checklist (1-page landscape)
              </span>
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onPrintFullList();
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-stone-50 cursor-pointer"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-700 shrink-0">
              <List className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-stone-900">
                Full Schedule (List View)
              </span>
              <span className="block text-[11px] text-stone-500">
                Match cards + assigned lineups
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
