import React, { useEffect, useRef, useState } from 'react';

function formatModelName(model) {
  if (!model) return '';
  return model
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatPodLabel(pod) {
  if (!pod) return 'Local server';
  if (/^[\d.]+$/.test(pod.trim())) return 'Local server';
  return pod;
}

export function StatusBadge({ online, checking, pod, model }) {
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!pinnedOpen) return undefined;
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setPinnedOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setPinnedOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [pinnedOpen]);

  if (checking && !pod) {
    return (
      <div
        className="inline-flex items-center gap-1.5 rounded-full border border-black/5 bg-white/70 px-2.5 py-1 text-xs font-medium text-zinc-500 backdrop-blur-xl transition-all duration-150 ease-out dark:border-white/10 dark:bg-white/5 dark:text-zinc-400"
        aria-live="polite"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-pulse" aria-hidden="true" />
        <span>Connecting</span>
      </div>
    );
  }

  if (!online) {
    return (
      <div
        className="inline-flex items-center gap-1.5 rounded-full border border-red-500/15 bg-red-500/[0.06] px-2.5 py-1 text-xs font-medium text-red-600 backdrop-blur-xl transition-all duration-150 ease-out dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
        aria-live="polite"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
        <span>Offline</span>
      </div>
    );
  }

  const shortModel = formatModelName(model);
  const podDisplay = formatPodLabel(pod);
  const showPopover = pinnedOpen || hovered;

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={() => setPinnedOpen((v) => !v)}
        aria-expanded={showPopover}
        className="inline-flex items-center gap-1.5 rounded-full border border-black/5 bg-white/70 px-2.5 py-1 text-xs font-medium text-zinc-700 backdrop-blur-xl transition-all duration-150 ease-out hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
        aria-live="polite"
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
        <span>Connected</span>
        {shortModel && (
          <span className="hidden text-zinc-400 dark:text-zinc-400 sm:inline">
            · {shortModel}
          </span>
        )}
      </button>

      {showPopover && (
        <div
          role="tooltip"
          className="absolute right-0 top-full z-40 mt-2 w-max max-w-[240px] rounded-2xl border border-black/5 bg-white/90 px-3 py-2 text-left shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl animate-message-in dark:border-white/10 dark:bg-zinc-900/95 dark:shadow-[0_8px_30px_rgba(0,0,0,0.45)]"
        >
          <p className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">Served by</p>
          <p className="mt-0.5 truncate text-xs font-medium text-zinc-700 dark:text-zinc-200">
            {podDisplay}
          </p>
        </div>
      )}
    </div>
  );
}
