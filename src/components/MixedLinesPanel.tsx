import { AlertTriangle, CheckCircle2, Sparkles, Users } from 'lucide-react';
import {
  formatRating,
  type MatchPairingAnalysis,
} from '../lib/mixedDoubles';

interface MixedLinesBadgeProps {
  analysis: MatchPairingAnalysis;
}

export function MixedLinesBadge({ analysis }: MixedLinesBadgeProps) {
  const limit = formatRating(analysis.maxCombined);

  if (analysis.hasAssignedLineup) {
    if (analysis.assignedHasErrors) {
      return (
        <span
          className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-bold text-red-700 tabular-nums"
          title="One or more assigned mixed doubles lines exceed the rating limit or are missing a partner"
        >
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>Lineup Check</span>
        </span>
      );
    }

    const complete = analysis.assignedValidCount >= analysis.requiredLines;
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums border ${
          complete
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-sky-50 border-sky-200 text-sky-800'
        }`}
        title={`${analysis.assignedValidCount} of ${analysis.requiredLines} mixed doubles lines assigned (all ≤ ${limit})`}
      >
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        <span>
          {analysis.assignedValidCount}/{analysis.requiredLines} lines set
        </span>
      </span>
    );
  }

  if (analysis.canFieldFullMatch) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums"
        title={`Can form up to ${analysis.maxLegalLines} legal mixed doubles pairs (≤ ${limit})`}
      >
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        <span>
          {analysis.requiredLines}/{analysis.requiredLines} lines ≤ {limit}
        </span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-300 px-2 py-0.5 text-[11px] font-bold text-amber-900 tabular-nums"
      title={analysis.shortfallReason || `Fewer than ${analysis.requiredLines} legal mixed pairs`}
    >
      <AlertTriangle className="h-3 w-3 text-amber-600 shrink-0" />
      <span>
        {analysis.maxLegalLines}/{analysis.requiredLines} lines ≤ {limit}
      </span>
    </span>
  );
}

interface MixedLinesPanelProps {
  analysis: MatchPairingAnalysis;
}

export function MixedLinesPanel({ analysis }: MixedLinesPanelProps) {
  const limit = formatRating(analysis.maxCombined);

  if (analysis.hasAssignedLineup) {
    return (
      <div className="rounded-xl border border-stone-200/90 bg-stone-50/70 overflow-hidden">
        <div className="px-3.5 py-2 border-b border-stone-200/80 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
            <Users className="h-3.5 w-3.5 text-[#c84b31]" />
            <span>
              Assigned Mixed Doubles Courts ({analysis.requiredLines} lines, ≤ {limit})
            </span>
          </div>
          <MixedLinesBadge analysis={analysis} />
        </div>

        <ul className="divide-y divide-stone-200/60">
          {analysis.assignedLines.map((line) => {
            const woman = line.women[0];
            const man = line.men[0];

            return (
              <li
                key={line.lineKey}
                className={`px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-xs ${
                  line.isValid ? 'bg-white' : 'bg-red-50/70'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="rounded-md bg-stone-900 text-white px-2 py-0.5 text-[11px] font-bold shrink-0">
                    {line.lineLabel}
                  </span>
                  <span className="font-semibold text-stone-800">
                    {woman ? (
                      <>
                        {woman.name}{' '}
                        <span className="text-rose-700 tabular-nums">({woman.rank})</span>
                      </>
                    ) : (
                      <span className="text-red-600 italic">Missing Woman</span>
                    )}
                  </span>
                  <span className="text-stone-400 font-bold">+</span>
                  <span className="font-semibold text-stone-800">
                    {man ? (
                      <>
                        {man.name}{' '}
                        <span className="text-sky-700 tabular-nums">({man.rank})</span>
                      </>
                    ) : (
                      <span className="text-red-600 italic">Missing Man</span>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {line.combinedRating !== null && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        line.isRatingValid
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-100 text-red-800 border border-red-300'
                      }`}
                    >
                      {formatRating(line.combinedRating)} / {limit}
                    </span>
                  )}
                  {line.issue && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{line.issue}</span>
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  // No lineup entered in sheet yet -> show 7.0 feasibility & suggested legal 3-line pairings
  const previewPairs = analysis.optimalPairs.slice(0, analysis.requiredLines);
  const extraPairs = Math.max(0, analysis.optimalPairs.length - analysis.requiredLines);

  return (
    <div
      className={`rounded-xl border overflow-hidden ${
        analysis.canFieldFullMatch
          ? 'border-stone-200/90 bg-stone-50/50'
          : 'border-amber-300 bg-amber-50/60'
      }`}
    >
      <div className="px-3.5 py-2 border-b border-stone-200/70 bg-white/90 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
          <Sparkles className="h-3.5 w-3.5 text-[#c84b31]" />
          <span>
            3-Line Mixed Pairing Check (1W + 1M ≤ {limit})
          </span>
        </div>
        <MixedLinesBadge analysis={analysis} />
      </div>

      <div className="p-3.5 space-y-2.5 text-xs">
        {analysis.shortfallReason && (
          <div className="flex items-start gap-2 rounded-lg bg-amber-100/80 border border-amber-300 px-3 py-2 text-amber-950 font-semibold">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{analysis.shortfallReason}</span>
          </div>
        )}

        {previewPairs.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
              Sample Legal Pairings from Available Players
            </p>
            <ul className="space-y-1.5">
              {previewPairs.map((pair, idx) => (
                <li
                  key={`${pair.woman.id}-${pair.man.id}`}
                  className="rounded-lg bg-white border border-stone-200/80 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-stone-400">Court {idx + 1}</span>
                    <span className="font-semibold text-stone-800">
                      {pair.woman.name}{' '}
                      <span className="text-rose-700 tabular-nums">
                        ({formatRating(pair.womanRating)})
                      </span>
                    </span>
                    <span className="text-stone-400">+</span>
                    <span className="font-semibold text-stone-800">
                      {pair.man.name}{' '}
                      <span className="text-sky-700 tabular-nums">
                        ({formatRating(pair.manRating)})
                      </span>
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700 tabular-nums">
                    {formatRating(pair.combinedRating)}
                  </span>
                </li>
              ))}
            </ul>
            {extraPairs > 0 && (
              <p className="text-[11px] text-stone-500">
                Up to {analysis.maxLegalLines} simultaneous ≤ {limit} mixed pairs possible with current availability.
              </p>
            )}
          </div>
        ) : (
          <p className="text-stone-500">No legal ≤ {limit} mixed pairs available with current availability.</p>
        )}
      </div>
    </div>
  );
}
