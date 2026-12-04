import React from 'react';
import { RefreshCw, X } from 'lucide-react';
import { UploadCard } from './UploadCard';
import { DocumentCard } from './DocumentCard';
import { EmptyState } from './EmptyState';

function SidebarContent({
  documents,
  loading,
  loadError,
  selectedDocIds,
  uploading,
  uploadProgress,
  uploadError,
  deletingId,
  onRetryLoad,
  onToggleSelect,
  onClearSelection,
  onUpload,
  onDelete,
  onClearUploadError,
  onCloseMobile,
}) {
  const countText = `${documents.length} ${documents.length === 1 ? 'document' : 'documents'}`;

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between px-1">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Library
            </h2>
            <span className="rounded-full border border-black/5 bg-white/70 px-2 py-0.5 text-[11px] font-medium text-zinc-500 backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:text-zinc-400">
              {countText}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            {selectedDocIds.length === 0
              ? 'Searching all documents'
              : `Filtering ${selectedDocIds.length} selected`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedDocIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-full border border-black/5 bg-white/70 px-2.5 py-1 text-xs font-medium text-zinc-700 backdrop-blur-xl transition-all duration-150 ease-out hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
            >
              Clear
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-full p-1.5 text-zinc-500 transition-colors duration-150 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:text-zinc-400 dark:hover:bg-white/10 lg:hidden"
              aria-label="Close documents sidebar"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <UploadCard
        uploading={uploading}
        uploadProgress={uploadProgress}
        uploadError={uploadError}
        onClearError={onClearUploadError}
        onUpload={onUpload}
      />

      <div className="thin-scrollbar flex-1 overflow-y-auto px-0.5 pt-0.5">
        {loading ? (
          <div className="grid grid-cols-1 gap-2.5" aria-label="Loading documents">
            {[0, 1, 2].map((key) => (
              <div
                key={key}
                className="h-[72px] rounded-3xl border border-black/5 bg-white/60 p-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <div className="skeleton-shimmer h-5 w-5 rounded-full animate-shimmer" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton-shimmer h-3.5 w-3/4 rounded-full animate-shimmer" />
                    <div className="skeleton-shimmer h-2.5 w-1/2 rounded-full animate-shimmer" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="rounded-3xl border border-black/5 bg-white/70 p-4 text-center shadow-[0_8px_30px_rgba(0,0,0,0.06)] backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
            <p className="text-[13px] text-zinc-600 dark:text-zinc-300">{loadError}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-3.5 py-1.5 text-xs font-medium text-white transition-all duration-150 ease-out hover:bg-[#0062c4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : documents.length === 0 ? (
          <EmptyState variant="documents" />
        ) : (
          <div className="grid grid-cols-1 gap-2.5 pb-2">
            {documents.map((doc) => (
              <DocumentCard
                key={doc.doc_id}
                doc={doc}
                selected={selectedDocIds.includes(doc.doc_id)}
                isDeleting={deletingId === doc.doc_id}
                onToggle={onToggleSelect}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function DocumentGrid({ mobileOpen, onCloseMobile, ...props }) {
  return (
    <>
      {/* Desktop bento sidebar */}
      <aside className="hidden w-[340px] shrink-0 lg:block" aria-label="Document library">
        <SidebarContent {...props} />
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Document library"
        >
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-[340px] max-w-[85vw] flex-col border-r border-black/5 bg-[#f5f5f7]/95 p-5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#0a0a0a]/95">
            <SidebarContent {...props} onCloseMobile={onCloseMobile} />
          </div>
        </div>
      )}
    </>
  );
}
