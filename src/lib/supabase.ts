import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/**
 * Returns a Supabase client when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.
 * Without them FLOWCRM runs in demo mode with a local, fully seeded workspace.
 */
export function supabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) client = createClient(url as string, anonKey as string);
  return client;
}

export const ATTACHMENT_BUCKET = 'customer-attachments';
