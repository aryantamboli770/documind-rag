import React, { useCallback, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { DocumentGrid } from './components/DocumentGrid';
import { ChatPanel } from './components/ChatPanel';
import { Toast } from './components/Toast';
import { useHealth } from './hooks/useHealth';
import { useDocuments } from './hooks/useDocuments';
import { useChat } from './hooks/useChat';

const THEME_STORAGE_KEY = 'documind-theme';

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [darkMode]);

  const addToast = useCallback(({ type = 'success', message }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const { online, checking, updatePod } = useHealth();

  const {
    documents,
    loading: docsLoading,
    loadError: docsError,
    selectedDocIds,
    uploading,
    uploadProgress,
    uploadError,
    deletingId,
    fetchDocuments,
    toggleSelect,
    clearSelection,
    handleUpload,
    handleDelete,
    clearUploadError,
  } = useDocuments({
    onPodUpdate: updatePod,
    onToast: addToast,
  });

  const {
    messages,
    isLoading: chatLoading,
    error: chatError,
    submitQuestion,
    retryLast,
    clearChat,
  } = useChat({
    selectedDocIds,
    onPodUpdate: updatePod,
  });

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[#f5f5f7] text-zinc-900 dark:bg-[#050505] dark:text-zinc-100">
      {/* Ambient background circles */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-32 -top-32 h-[540px] w-[540px] rounded-full bg-[#0071e3] opacity-[0.08] blur-[120px] dark:opacity-[0.10]" />
        <div className="absolute -bottom-40 -right-24 h-[520px] w-[520px] rounded-full bg-violet-500 opacity-[0.08] blur-[120px] dark:opacity-[0.09]" />
      </div>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <TopBar
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          documentCount={documents.length}
          onOpenSidebar={() => setMobileSidebarOpen(true)}
        />

        {!online && !checking && (
          <div
            role="alert"
            className="border-b border-red-500/15 bg-red-500/[0.08] px-6 py-2 text-center text-[13px] font-medium text-red-700 backdrop-blur-xl dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
          >
            <span className="inline-flex items-center gap-1.5">
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              Backend is currently offline. Check that the API server is running and reachable.
            </span>
          </div>
        )}

        <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 gap-6 p-6">
          <DocumentGrid
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            documents={documents}
            loading={docsLoading}
            loadError={docsError}
            selectedDocIds={selectedDocIds}
            uploading={uploading}
            uploadProgress={uploadProgress}
            uploadError={uploadError}
            deletingId={deletingId}
            onRetryLoad={() => fetchDocuments()}
            onToggleSelect={toggleSelect}
            onClearSelection={clearSelection}
            onUpload={handleUpload}
            onDelete={handleDelete}
            onClearUploadError={clearUploadError}
          />

          <ChatPanel
            messages={messages}
            isLoading={chatLoading}
            error={chatError}
            selectedDocCount={selectedDocIds.length}
            onSend={(q) => submitQuestion(q)}
            onRetry={retryLast}
            onClear={clearChat}
          />
        </main>
      </div>

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
