import React from 'react';
import { ArrowRight, FileText, MessageSquareText, Search, UploadCloud } from 'lucide-react';

const SUGGESTION_PROMPTS = [
  'Summarize the key points across the uploaded documents.',
  'What are the main recommendations or conclusions?',
  'List any important numbers, dates, or requirements mentioned.',
];

export function EmptyState({ variant = 'chat', onSelectPrompt }) {
  if (variant === 'documents') {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-black/10 bg-white/40 px-5 py-10 text-center dark:border-white/10 dark:bg-white/[0.02]">
        <div className="mb-3 flex items-center justify-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-black/5 bg-white/80 text-zinc-500 shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-zinc-400">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="-ml-3 mt-3 flex h-8 w-8 items-center justify-center rounded-xl border border-black/5 bg-white text-[#0071e3] shadow-sm dark:border-white/10 dark:bg-zinc-900">
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
          Upload a PDF to get started
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          Indexed pages will appear here as cards.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center px-4 py-10 text-center">
      <div className="mb-4 flex items-center justify-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-black/5 bg-white/80 text-[#0071e3] shadow-[0_4px_20px_rgba(0,0,0,0.05)] dark:border-white/10 dark:bg-white/5">
          <MessageSquareText className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="-ml-2 -mt-6 flex h-7 w-7 items-center justify-center rounded-full border border-black/5 bg-white text-zinc-500 shadow-sm dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-400">
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
        </div>
      </div>

      <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
        Ask anything about your documents
      </h2>
      <p className="mt-1 max-w-md text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">
        Answers are grounded in your uploaded PDFs with page-level citations.
      </p>

      <div className="mt-6 flex w-full max-w-md flex-col gap-2">
        {SUGGESTION_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSelectPrompt?.(prompt)}
            className="group flex items-center justify-between gap-3 rounded-full border border-black/5 bg-white/75 px-4 py-2.5 text-left text-[13px] font-medium text-zinc-700 shadow-[0_2px_12px_rgba(0,0,0,0.03)] backdrop-blur-xl transition-all duration-150 ease-out hover:-translate-y-[1px] hover:border-black/10 hover:bg-white hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:border-white/20 dark:hover:bg-white/10"
          >
            <span className="truncate">{prompt}</span>
            <ArrowRight
              className="h-3.5 w-3.5 shrink-0 -translate-x-1 text-zinc-400 opacity-0 transition-all duration-150 ease-out group-hover:translate-x-0 group-hover:text-[#0071e3] group-hover:opacity-100"
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
