import React, { useRef, useState } from 'react';
import { AlertCircle, ChevronDown, Loader2, SlidersHorizontal, UploadCloud, X } from 'lucide-react';

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function UploadCard({
  uploading,
  uploadProgress,
  uploadError,
  onClearError,
  onUpload,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [chunkSize, setChunkSize] = useState(800);
  const [chunkOverlap, setChunkOverlap] = useState(150);
  const [clientError, setClientError] = useState('');

  const invalidChunkConfig = chunkOverlap >= chunkSize;
  const activeError = clientError || uploadError;

  const validateAndUpload = async (file) => {
    if (!file) return;
    setClientError('');
    onClearError?.();

    const isPdf =
      file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    if (!isPdf) {
      setClientError('Only PDF files (.pdf) are supported.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setClientError('File exceeds the 10 MB limit.');
      return;
    }

    if (invalidChunkConfig) {
      setClientError('Chunk overlap must be smaller than chunk size.');
      return;
    }

    await onUpload(file, { chunkSize, chunkOverlap });
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    validateAndUpload(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (uploading) return;
    const file = event.dataTransfer.files?.[0];
    validateAndUpload(file);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!uploading) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const openPicker = () => {
    if (!uploading && !invalidChunkConfig) {
      inputRef.current?.click();
    }
  };

  return (
    <div className="rounded-3xl border border-black/5 bg-white/70 p-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)] backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Choose PDF file"
      />

      <button
        type="button"
        onClick={openPicker}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        disabled={uploading || invalidChunkConfig}
        className={[
          'flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-5 text-center transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98]',
          isDragging
            ? 'scale-[1.01] border-[#0071e3] bg-[#0071e3]/[0.06]'
            : 'border-black/10 bg-black/[0.015] hover:border-black/20 hover:bg-white/60 dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-white/25 dark:hover:bg-white/[0.05]',
          uploading || invalidChunkConfig ? 'cursor-not-allowed opacity-70' : 'cursor-pointer',
        ].join(' ')}
      >
        {uploading ? (
          <div className="flex w-full flex-col items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0071e3]/10 text-[#0071e3]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            </div>
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
              {uploadProgress < 100
                ? `Uploading... ${uploadProgress}%`
                : 'Indexing PDF chunks...'}
            </span>
            <div className="h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[#0071e3] transition-all duration-150 ease-out"
                style={{ width: `${Math.max(uploadProgress, 12)}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#0071e3]/10 text-[#0071e3] dark:bg-[#0071e3]/15">
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
              Drop PDF or click to upload
            </span>
            <span className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">
              Up to 10 MB · 50 pages
            </span>
          </>
        )}
      </button>

      {activeError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-2xl border border-red-500/15 bg-red-500/[0.06] px-3 py-2 text-xs text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="flex-1 leading-relaxed">{activeError}</span>
          <button
            type="button"
            onClick={() => {
              setClientError('');
              onClearError?.();
            }}
            className="rounded-full p-0.5 transition-colors duration-150 hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98]"
            aria-label="Dismiss upload error"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="mt-2.5">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="inline-flex w-full items-center justify-between rounded-full px-2.5 py-1 text-xs font-medium text-zinc-400 transition-colors duration-150 ease-out hover:bg-black/[0.03] hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40 active:scale-[0.98] dark:text-zinc-500 dark:hover:bg-white/[0.05] dark:hover:text-zinc-300"
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
            Advanced
          </span>
          <ChevronDown
            className={`h-3 w-3 transition-transform duration-200 ease-out ${
              showAdvanced ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showAdvanced && (
          <div className="mt-2 space-y-3 rounded-2xl border border-black/5 bg-black/[0.02] p-3 dark:border-white/10 dark:bg-white/[0.03]">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="chunk-size" className="text-zinc-500 dark:text-zinc-400">
                  Chunk size
                </label>
                <span className="font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
                  {chunkSize} chars
                </span>
              </div>
              <input
                id="chunk-size"
                type="range"
                min={300}
                max={2000}
                step={50}
                value={chunkSize}
                disabled={uploading}
                onChange={(e) => setChunkSize(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#0071e3]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="chunk-overlap" className="text-zinc-500 dark:text-zinc-400">
                  Chunk overlap
                </label>
                <span className="font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
                  {chunkOverlap} chars
                </span>
              </div>
              <input
                id="chunk-overlap"
                type="range"
                min={0}
                max={500}
                step={10}
                value={chunkOverlap}
                disabled={uploading}
                onChange={(e) => setChunkOverlap(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#0071e3]"
              />
            </div>

            {invalidChunkConfig && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                Overlap ({chunkOverlap}) must be smaller than chunk size ({chunkSize}).
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
