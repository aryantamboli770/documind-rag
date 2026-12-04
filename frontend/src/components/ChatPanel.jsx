import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowUp, RotateCcw, Trash2 } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { MessageBubble } from './MessageBubble';
import { TypingDots } from './TypingDots';

const MAX_QUESTION_LEN = 1500;
const COUNTER_THRESHOLD = 1100;

export function ChatPanel({
  messages,
  isLoading,
  error,
  selectedDocCount,
  onSend,
  onRetry,
  onClear,
}) {
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const trimmedLength = input.trim().length;
  const canSend = !isLoading && trimmedLength >= 2 && input.length <= MAX_QUESTION_LEN;

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    bottomRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [messages, isLoading, error]);

  const handleSubmit = (event) => {
    event?.preventDefault();
    if (!canSend) return;
    const question = input;
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    onSend(question);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handleInputChange = (event) => {
    const value = event.target.value.slice(0, MAX_QUESTION_LEN);
    setInput(value);
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
    }
  };

  const scopeLabel =
    selectedDocCount === 0
      ? 'Searching all documents'
      : `Searching ${selectedDocCount} selected ${selectedDocCount === 1 ? 'document' : 'documents'}`;

  return (
    <section
      aria-label="Chat"
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-black/5 bg-white/70 shadow-[0_8px_30px_rgba(0,0,0,0.06)] backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)]"
    >
      {/* Slim chat header */}
      <div className="flex items-center justify-between border-b border-black/5 px-6 py-3 dark:border-white/10">
        <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
          {scopeLabel}
        </span>

        {(messages.length > 0 || error) && (
          <button
            type="button"
            onClick={onClear}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/5 bg-white/70 px-3 py-1 text-xs font-medium text-zinc-600 transition-all duration-150 ease-out hover:bg-white hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-zinc-100"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            Clear chat
          </button>
        )}
      </div>

      {/* Scrollable messages area */}
      <div className="thin-scrollbar flex-1 overflow-y-auto px-5 py-5 sm:px-6">
        {messages.length === 0 && !isLoading && !error ? (
          <EmptyState
            variant="chat"
            onSelectPrompt={(prompt) => {
              if (!isLoading) onSend(prompt);
            }}
          />
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}

            {isLoading && <TypingDots />}

            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/15 bg-red-500/[0.06] px-4 py-3 text-sm text-red-700 animate-message-in dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
              >
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
                  <span>{error.message}</span>
                </div>
                {error.retryable && (
                  <button
                    type="button"
                    onClick={onRetry}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white transition-all duration-150 ease-out hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 active:scale-[0.98] disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Floating pill composer pinned at bottom */}
      <div className="px-4 pb-4 pt-2 sm:px-6">
        <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
          <div className="flex items-end gap-2.5 rounded-[28px] border border-black/5 bg-white/90 py-2 pl-4 pr-2 shadow-[0_4px_20px_rgba(0,0,0,0.06)] backdrop-blur-xl transition-all duration-150 ease-out focus-within:border-[#0071e3]/50 focus-within:ring-2 focus-within:ring-[#0071e3]/20 dark:border-white/10 dark:bg-white/[0.07] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question about your PDFs..."
              aria-label="Ask a question"
              className="max-h-[140px] flex-1 resize-none bg-transparent py-1.5 text-sm leading-relaxed text-zinc-900 caret-[#0071e3] placeholder:text-zinc-400/80 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />

            <button
              type="submit"
              disabled={!canSend}
              aria-label="Send message"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0071e3] text-white transition-all duration-150 ease-out hover:bg-[#0062c4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-white/10 dark:disabled:text-zinc-500"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-1.5 flex min-h-[16px] items-center justify-between px-3 text-[11px]">
            <span
              className={`text-zinc-400 transition-opacity duration-150 ease-out dark:text-zinc-500 ${
                isFocused ? 'opacity-100' : 'opacity-0'
              }`}
            >
              Enter to send, Shift+Enter for new line
            </span>
            {input.length >= COUNTER_THRESHOLD && (
              <span
                className={[
                  'tabular-nums font-medium',
                  input.length >= MAX_QUESTION_LEN
                    ? 'text-red-600 dark:text-red-400'
                    : input.length >= 1400
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-zinc-400 dark:text-zinc-500',
                ].join(' ')}
              >
                {input.length} / {MAX_QUESTION_LEN}
              </span>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
