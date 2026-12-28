import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileText,
  Image,
  Loader2,
  Printer,
} from 'lucide-react';
import type { MatchColumn } from '../types/schedule';

interface PrintMenuProps {
  nextMatch: MatchColumn | null;
  isExportingPng: boolean;
  onPrintFull: () => void;
  onPrintNextMatch: () => void;
  onDownloadNextMatchPng: () => void;
}

function formatNextMatchSubtitle(match: MatchColumn | null): string {
  if (!match) return 'No upcoming match scheduled';
  const datePart = match.weekdayLabel
    ? `${match.weekdayLabel}, ${match.dateLabel}`
    : match.dateLabel;
  const oppPart = match.isBye
    ? 'BYE'
    : match.vsTeam
      ? `vs ${match.vsTeam}`
      : 'Opponent TBD';
  return `${datePart} · ${oppPart}`;
}

export function PrintMenu({
  nextMatch,
  isExportingPng,
  onPrintFull,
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

  const subtitle = formatNextMatchSubtitle(nextMatch);
  const nextMatchDisabled = !nextMatch;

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
          <div className="px-3 py-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Next Match &amp; Balls
            </p>
            <p className="text-[11px] font-medium text-stone-700 truncate tabular-nums">
              {subtitle}
            </p>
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
                Image for group chats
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
                1-page portrait lineup &amp; balls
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
              <Printer className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-stone-900">
                Full Schedule &amp; Checklist
              </span>
              <span className="block text-[11px] text-stone-500">
                1-page landscape PDF / print
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
