import React, { useState } from 'react';
import { Check, Loader2, Trash2 } from 'lucide-react';

export function DocumentCard({ doc, selected, isDeleting, onToggle, onDelete }) {
  const [confirming, setConfirming] = useState(false);

  const pageLabel = `${doc.page_count} ${doc.page_count === 1 ? 'page' : 'pages'}`;
  const chunkLabel = `${doc.chunk_count} ${doc.chunk_count === 1 ? 'chunk' : 'chunks'}`;

  return (
    <div
      className={[
        'group relative rounded-3xl border p-3.5 backdrop-blur-xl transition-all duration-200 ease-out hover:-translate-y-[1px]',
        selected
          ? 'border-transparent bg-white/85 ring-[1.5px] ring-[#0071e3] shadow-[0_8px_30px_rgba(0,113,227,0.10)] dark:bg-white/[0.08] dark:shadow-[0_8px_30px_rgba(0,0,0,0.45)]'
          : 'border-black/5 bg-white/70 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.08)] dark:border-white/10 dark:bg-white/5 dark:shadow-[0_4px_20px_rgba(0,0,0,0.25)] dark:hover:bg-white/[0.07] dark:hover:shadow-[0_10px_28px_rgba(0,0,0,0.45)]',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onToggle(doc.doc_id)}
          aria-pressed={selected}
          aria-label={`${selected ? 'Deselect' : 'Select'} ${doc.filename}`}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-2xl text-left transition-transform duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.99]"
        >
          <span
            className={[
              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-150 ease-out',
              selected
                ? 'border-[#0071e3] bg-[#0071e3] text-white'
                : 'border-black/15 bg-white/80 text-transparent dark:border-white/20 dark:bg-white/5',
            ].join(' ')}
            aria-hidden="true"
          >
            <Check className="h-3 w-3 stroke-[2.5]" />
          </span>

          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="shrink-0 rounded-md border border-black/5 bg-black/[0.04] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-white/10 dark:bg-white/10 dark:text-zinc-400">
                PDF
              </span>
              <span
                className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100"
                title={doc.filename}
              >
                {doc.filename}
              </span>
            </span>
            <span className="mt-1 block text-[13px] text-zinc-500 dark:text-zinc-400">
              {pageLabel} / {chunkLabel}
            </span>
          </span>
        </button>

        {!confirming && (
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => setConfirming(true)}
            aria-label={`Delete ${doc.filename}`}
            className={[
              'shrink-0 rounded-full p-1.5 text-zinc-400 transition-all duration-150 ease-out hover:bg-black/5 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-red-400',
              isDeleting
                ? 'opacity-100'
                : 'opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100',
            ].join(' ')}
          >
            {isDeleting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {confirming && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/5 pt-2.5 dark:border-white/10">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Remove document?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setConfirming(false)}
              className="rounded-full border border-black/5 bg-white/80 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-all duration-150 ease-out hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:border-white/10 dark:bg-white/10 dark:text-zinc-200 dark:hover:bg-white/15"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onDelete(doc)}
              className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-xs font-medium text-white transition-all duration-150 ease-out hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 active:scale-[0.98] disabled:opacity-60"
            >
              {isDeleting && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
