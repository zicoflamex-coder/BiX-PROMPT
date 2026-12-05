import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** False until both public values are provided at build time; the UI then hides every account feature. */
export const isConfigured = Boolean(url && anonKey);

// Only the public anon key is ever used in the browser. PKCE keeps auth links
// compatible with HashRouter (the code arrives as ?code=, not in the #fragment).
export const supabase: SupabaseClient | null = isConfigured
  ? createClient(url as string, anonKey as string, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

/** Absolute URL of the site root, used as the redirect target of e-mail links. */
export const siteUrl = (): string => window.location.origin + import.meta.env.BASE_URL;
