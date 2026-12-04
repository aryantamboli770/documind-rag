import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function Toast({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full border border-black/5 bg-white/90 py-2 pl-3.5 pr-2.5 text-[13px] font-medium text-zinc-800 shadow-[0_8px_30px_rgba(0,0,0,0.10)] backdrop-blur-xl animate-toast-in dark:border-white/10 dark:bg-zinc-900/95 dark:text-zinc-100 dark:shadow-[0_8px_30px_rgba(0,0,0,0.45)]"
          >
            {isError ? (
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-500" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
            )}
            <span className="truncate">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-full p-1 text-zinc-400 transition-colors duration-150 hover:bg-black/5 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:hover:bg-white/10 dark:hover:text-zinc-200"
              aria-label="Dismiss notification"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
