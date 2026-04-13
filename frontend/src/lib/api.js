const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

function getSessionId() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('sessionId');
}

function authHeaders() {
  const sessionId = getSessionId();
  return sessionId ? { 'X-Session-ID': sessionId } : {};
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  // Auth
  getLoginUrl: () => apiFetch('/api/auth/login'),
  getSession: (sessionId) => apiFetch(`/api/auth/session/${sessionId}`),

  // Papers
  listPapers: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return apiFetch(`/api/papers${qs ? `?${qs}` : ''}`);
  },
  getPaper: (id) => apiFetch(`/api/papers/${id}`),
  syncLibrary: () => apiFetch('/api/papers/sync', { method: 'POST' }),
  processPaper: (id) => apiFetch(`/api/papers/${id}/process/sync`, { method: 'POST' }),

  // Summaries
  listSummaries: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/api/summaries${qs ? `?${qs}` : ''}`);
  },
  getSummary: (paperId) => apiFetch(`/api/summaries/${paperId}`),
};
