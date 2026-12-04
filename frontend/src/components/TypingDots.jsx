import React from 'react';

export function TypingDots() {
  return (
    <div className="flex justify-start animate-message-in">
      <div
        className="inline-flex items-center gap-1.5 rounded-3xl rounded-bl-lg border border-black/5 bg-white/80 px-4 py-3 shadow-[0_4px_20px_rgba(0,0,0,0.04)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.06]"
        role="status"
        aria-label="Assistant is thinking"
      >
        <span
          className="h-2 w-2 rounded-full bg-zinc-400 animate-pulse dark:bg-zinc-500"
          style={{ animationDelay: '0ms' }}
        />
        <span
          className="h-2 w-2 rounded-full bg-zinc-400 animate-pulse dark:bg-zinc-500"
          style={{ animationDelay: '180ms' }}
        />
        <span
          className="h-2 w-2 rounded-full bg-zinc-400 animate-pulse dark:bg-zinc-500"
          style={{ animationDelay: '360ms' }}
        />
      </div>
    </div>
  );
}
