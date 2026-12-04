import React from 'react';
import { FileText } from 'lucide-react';

export function CitationChips({ citations, activeIndex, onSelect }) {
  if (!citations || citations.length === 0) return null;

  const activeCitation =
    activeIndex !== null && activeIndex >= 0 && activeIndex < citations.length
      ? citations[activeIndex]
      : null;

  const scorePct = activeCitation
    ? Math.max(0, Math.min(100, Math.round((activeCitation.score || 0) * 100)))
    : 0;

  return (
    <div className="mt-3 border-t border-black/5 pt-2.5 dark:border-white/10">
      <div className="flex flex-wrap gap-1.5">
        {citations.map((cite, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={`${cite.source_index}-${cite.filename}-${cite.page}`}
              type="button"
              onClick={() => onSelect(isActive ? null : idx)}
              aria-expanded={isActive}
              title={`${cite.filename} — Page ${cite.page}`}
              className={[
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98]',
                isActive
                  ? 'border-[#0071e3] bg-[#0071e3] text-white'
                  : 'border-black/5 bg-black/[0.03] text-zinc-600 hover:border-black/10 hover:bg-black/[0.06] hover:text-zinc-900 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-zinc-100',
              ].join(' ')}
            >
              <FileText className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
              <span>p.{cite.page}</span>
            </button>
          );
        })}
      </div>

      {activeCitation && (
        <div className="mt-2.5 rounded-2xl border border-black/5 bg-black/[0.025] p-3 text-xs animate-message-in dark:border-white/10 dark:bg-white/[0.04]">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium text-zinc-800 dark:text-zinc-100">
              {activeCitation.filename} · Page {activeCitation.page}
            </span>
            <span className="shrink-0 text-[11px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
              {scorePct}% match
            </span>
          </div>

          <div className="my-2 h-1 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#0071e3] transition-all duration-200 ease-out"
              style={{ width: `${scorePct}%` }}
            />
          </div>

          <div className="rounded-xl bg-white/70 p-2.5 leading-relaxed text-zinc-600 dark:bg-white/[0.04] dark:text-zinc-300">
            {activeCitation.snippet}
          </div>
        </div>
      )}
    </div>
  );
}
