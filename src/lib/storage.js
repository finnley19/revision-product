// localStorage keeps only per-device bits: session-restore position and the
// local-dev API key. All study data lives in Supabase (see db.js).
export var SESSION = 'cima_session', APIKEY = 'cima_api_key';

export function load(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch(e) { return null; } }
export function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} }

export function getApiKey() { return localStorage.getItem(APIKEY) || ''; }
export function setApiKeyStored(k) { localStorage.setItem(APIKEY, k); }
