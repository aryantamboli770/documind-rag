import { useCallback, useEffect, useState } from 'react';
import { deleteDocument, getDocuments, uploadDocument } from '../api/client';

export function useDocuments({ onPodUpdate, onToast } = {}) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const fetchDocuments = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setLoadError('');
      try {
        const data = await getDocuments();
        onPodUpdate?.(data?.served_by);
        const list = Array.isArray(data?.documents) ? data.documents : [];
        setDocuments(list);
        setSelectedDocIds((prev) => prev.filter((id) => list.some((doc) => doc.doc_id === id)));
      } catch (err) {
        setLoadError(err.message || 'Unable to load documents.');
      } finally {
        setLoading(false);
      }
    },
    [onPodUpdate]
  );

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const toggleSelect = useCallback((docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedDocIds([]);
  }, []);

  const handleUpload = useCallback(
    async (file, { chunkSize, chunkOverlap }) => {
      setUploading(true);
      setUploadProgress(0);
      setUploadError('');
      try {
        const res = await uploadDocument(file, {
          chunkSize,
          chunkOverlap,
          onProgress: (pct) => setUploadProgress(pct),
        });
        onPodUpdate?.(res?.served_by);
        onToast?.({
          type: 'success',
          message: `Uploaded "${res.filename}" (${res.chunks_indexed} chunks indexed).`,
        });
        await fetchDocuments({ silent: true });
        return true;
      } catch (err) {
        setUploadError(err.message || 'Upload failed.');
        return false;
      } finally {
        setUploading(false);
        setUploadProgress(0);
      }
    },
    [fetchDocuments, onPodUpdate, onToast]
  );

  const handleDelete = useCallback(
    async (doc) => {
      setDeletingId(doc.doc_id);
      try {
        const res = await deleteDocument(doc.doc_id);
        onPodUpdate?.(res?.served_by);
        setDocuments((prev) => prev.filter((d) => d.doc_id !== doc.doc_id));
        setSelectedDocIds((prev) => prev.filter((id) => id !== doc.doc_id));
        onToast?.({
          type: 'success',
          message: `Deleted "${doc.filename}".`,
        });
      } catch (err) {
        onToast?.({
          type: 'error',
          message: err.message || 'Could not delete document.',
        });
      } finally {
        setDeletingId(null);
      }
    },
    [onPodUpdate, onToast]
  );

  const clearUploadError = useCallback(() => {
    setUploadError('');
  }, []);

  return {
    documents,
    loading,
    loadError,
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
  };
}
