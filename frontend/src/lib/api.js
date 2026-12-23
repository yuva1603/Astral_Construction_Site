// Accepts the API address with or without /api at the end, so a small
// mistake in the hosting settings can't break every request.
const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '');

export const API_URL = base.endsWith('/api') ? base : `${base}/api`;
