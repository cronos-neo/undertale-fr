import { base } from '$app/paths';
const API_BASE = `${base}/api`;
export const withBase = (path) => {
    if (!path || typeof path !== 'string') return base || '/';
    if (base && (path === base || path.startsWith(`${base}/`))) return path;
    return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
};
export const fetchWithAuth = async (url, options = {}) => {
    const resolved = url.startsWith('/') ? withBase(url) : url;
    const res = await fetch(resolved, {
        ...options,
        credentials: 'same-origin'
    });
    if (res.status === 401 && typeof window !== 'undefined' && !window.location.pathname.startsWith(`${base}/login`)) {
        localStorage.removeItem('user');
        window.location.href = `${base}/login`;
    }
    return res;
};
export const api = {
    async logout() {
        await fetch(`${API_BASE}/logout`, { method: 'POST', credentials: 'same-origin' });
        if (typeof window !== 'undefined') {
            localStorage.removeItem('user');
            window.location.href = `${base}/login`;
        }
    },
    async getFiles() {
        const res = await fetchWithAuth(`${API_BASE}/stats`);
        return await res.json();
    },
    async getFile(filename) {
        const res = await fetchWithAuth(`${API_BASE}/files/${encodeURIComponent(filename)}`);
        return await res.json();
    },
    async saveTranslation(filename, lineIndex, content, modifications = [], source = 'web') {
        const res = await fetchWithAuth(`${API_BASE}/save`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename, lineIndex, content, modifications, source })
        });
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || 'Save failed');
        }
        return await res.json();
    },
    async getHistory() {
        const res = await fetchWithAuth(`${API_BASE}/history?limit=100`);
        return await res.json();
    },
    async setValidation(filename, lineIndex, status) {
        const res = await fetchWithAuth(`${API_BASE}/validation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename, lineIndex, status })
        });
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || 'Validation save failed');
        }
        return await res.json();
    }
};
