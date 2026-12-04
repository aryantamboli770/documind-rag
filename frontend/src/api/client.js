const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const BUSY_ERROR_MESSAGE = 'The AI is busy right now. Please try again in a moment.';
const CHAT_TIMEOUT_MS = 60000;

export class ApiError extends Error {
  constructor(message, { status = 0, retryable = false, isNetworkError = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryable = retryable;
    this.isNetworkError = isNetworkError;
  }
}

function buildUrl(path) {
  return `${API_BASE_URL}${path}`;
}

async function parseErrorResponse(response) {
  let detail = '';
  try {
    const data = await response.json();
    if (typeof data?.detail === 'string') {
      detail = data.detail;
    } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      detail = data.detail[0].msg;
    }
  } catch {
    // Ignore JSON parse errors on non-JSON error bodies
  }

  if (response.status === 400 || response.status === 413 || response.status === 422) {
    return new ApiError(detail || `Request failed (${response.status}).`, {
      status: response.status,
      retryable: false,
      isNetworkError: false,
    });
  }

  if (response.status === 500 || response.status === 503 || response.status >= 500) {
    return new ApiError(BUSY_ERROR_MESSAGE, {
      status: response.status,
      retryable: true,
      isNetworkError: false,
    });
  }

  return new ApiError(detail || `Unexpected error (${response.status}).`, {
    status: response.status,
    retryable: response.status >= 500,
    isNetworkError: false,
  });
}

async function requestJson(path, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(buildUrl(path), {
      ...options,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw await parseErrorResponse(response);
    }

    return await response.json();
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError(BUSY_ERROR_MESSAGE, {
      status: 0,
      retryable: true,
      isNetworkError: true,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function getHealth() {
  return requestJson('/api/health', { method: 'GET' }, 8000);
}

export async function getDocuments() {
  return requestJson('/api/documents', { method: 'GET' }, 15000);
}

export function uploadDocument(file, { chunkSize = 800, chunkOverlap = 150, onProgress } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', buildUrl('/api/documents/upload'));
    xhr.timeout = 120000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      let data = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        data = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
        return;
      }

      if (xhr.status === 400 || xhr.status === 413 || xhr.status === 422) {
        reject(
          new ApiError(data?.detail || `Upload rejected (${xhr.status}).`, {
            status: xhr.status,
            retryable: false,
          })
        );
        return;
      }

      reject(
        new ApiError(BUSY_ERROR_MESSAGE, {
          status: xhr.status,
          retryable: true,
        })
      );
    };

    xhr.onerror = () => {
      reject(
        new ApiError(BUSY_ERROR_MESSAGE, {
          status: 0,
          retryable: true,
          isNetworkError: true,
        })
      );
    };

    xhr.ontimeout = () => {
      reject(
        new ApiError(BUSY_ERROR_MESSAGE, {
          status: 0,
          retryable: true,
          isNetworkError: true,
        })
      );
    };

    const formData = new FormData();
    formData.append('file', file);
    formData.append('chunk_size', String(chunkSize));
    formData.append('chunk_overlap', String(chunkOverlap));
    xhr.send(formData);
  });
}

export async function deleteDocument(docId) {
  return requestJson(`/api/documents/${encodeURIComponent(docId)}`, { method: 'DELETE' }, 15000);
}

export async function sendChat({ question, docIds, history }) {
  return requestJson(
    '/api/chat',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question,
        doc_ids: docIds && docIds.length > 0 ? docIds : null,
        history,
      }),
    },
    CHAT_TIMEOUT_MS
  );
}
