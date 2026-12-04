import React from 'react';
import { FileText, Moon, PanelLeft, Sun } from 'lucide-react';

export function TopBar({
  darkMode,
  onToggleDarkMode,
  onOpenSidebar,
  documentCount,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-[#f5f5f7]/75 backdrop-blur-xl dark:border-white/10 dark:bg-[#050505]/75">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/5 bg-white/70 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-all duration-150 ease-out hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10 lg:hidden"
            aria-label="Open documents sidebar"
          >
            <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Library ({documentCount})</span>
          </button>

          <div className="flex items-center gap-2.5">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0071e3] text-white shadow-sm"
              aria-hidden="true"
            >
              <FileText className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              DocuMind
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-black/5 bg-white/70 text-zinc-600 backdrop-blur-xl transition-all duration-150 ease-out hover:bg-white hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
          >
            {darkMode ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
