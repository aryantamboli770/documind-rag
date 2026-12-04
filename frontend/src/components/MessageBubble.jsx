import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { CitationChips } from './CitationChips';

const INLINE_CITATION_RE = /\[([^[\]]+?),\s*Page\s+(\d+)\]/gi;

function renderFormattedContent(text, citations, onSelectCitation) {
  if (!text) return null;

  const nodes = [];
  let lastIndex = 0;
  let match;

  INLINE_CITATION_RE.lastIndex = 0;
  while ((match = INLINE_CITATION_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const pageNum = Number.parseInt(match[2], 10);
    const matchedIdx = citations.findIndex((c) => Number(c.page) === pageNum);
    const matched = matchedIdx >= 0 ? citations[matchedIdx] : null;

    nodes.push(
      <button
        key={`cite-${match.index}-${pageNum}`}
        type="button"
        onClick={() => {
          if (matchedIdx >= 0) {
            onSelectCitation((prev) => (prev === matchedIdx ? null : matchedIdx));
          }
        }}
        title={
          matched
            ? `View excerpt from ${matched.filename}, Page ${pageNum}`
            : `Page ${pageNum}`
        }
        className={[
          'mx-0.5 inline-flex items-center rounded-full bg-[#0071e3]/10 px-2 py-0.5 align-baseline text-[11px] font-medium text-[#0071e3] transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:bg-[#0071e3]/20 dark:text-sky-300',
          matchedIdx >= 0
            ? 'cursor-pointer hover:bg-[#0071e3]/20 dark:hover:bg-[#0071e3]/30'
            : 'cursor-default',
        ].join(' ')}
      >
        p.{pageNum}
      </button>
    );

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function MessageBubble({ message }) {
  const [activeCitation, setActiveCitation] = useState(null);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end animate-message-in">
        <div className="max-w-[75%] rounded-3xl rounded-br-lg bg-[#0071e3] px-4 py-3 text-sm leading-relaxed text-white shadow-[0_4px_16px_rgba(0,113,227,0.18)] whitespace-pre-wrap break-words">
          {message.content}
        </div>
      </div>
    );
  }

  if (!message.grounded) {
    return (
      <div className="flex justify-start animate-message-in">
        <div className="max-w-[75%] rounded-3xl rounded-bl-lg border border-amber-500/20 bg-amber-50/90 px-4 py-3.5 text-sm text-amber-950 shadow-[0_4px_20px_rgba(0,0,0,0.04)] backdrop-blur-xl dark:border-amber-500/25 dark:bg-amber-950/30 dark:text-amber-100">
          <div className="flex items-start gap-2.5">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium leading-snug">
                No relevant information found in your documents.
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-amber-800/80 dark:text-amber-200/75">
                Try rephrasing your question or selecting different documents in the sidebar.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const citations = message.citations || [];

  return (
    <div className="flex justify-start animate-message-in">
      <div className="max-w-[75%] rounded-3xl rounded-bl-lg border border-black/5 bg-white/80 px-4 py-3 text-sm leading-relaxed text-zinc-800 shadow-[0_4px_20px_rgba(0,0,0,0.04)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-100 dark:shadow-[0_4px_20px_rgba(0,0,0,0.25)]">
        <div className="whitespace-pre-wrap break-words">
          {renderFormattedContent(message.content, citations, setActiveCitation)}
        </div>

        <CitationChips
          citations={citations}
          activeIndex={activeCitation}
          onSelect={setActiveCitation}
        />
      </div>
    </div>
  );
}
