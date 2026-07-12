import { createClient } from '@supabase/supabase-js';

// Credentials come from env vars only — this repo must never point at a
// database it doesn't own. Copy .env.example to .env for local dev; set the
// same vars in the hosting dashboard for deploys.
var url = import.meta.env.VITE_SUPABASE_URL;
var key = import.meta.env.VITE_SUPABASE_KEY;
if (!url || !key) {
  throw new Error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_KEY — see README.md');
}

export var supabase = createClient(url, key);
