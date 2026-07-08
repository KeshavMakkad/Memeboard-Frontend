/** Runtime configuration derived from Vite env vars. */

export const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000'
).replace(/\/$/, '');

export const TOKEN_KEY = 'memeboard_token';
