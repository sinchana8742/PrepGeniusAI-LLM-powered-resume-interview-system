import type { UserDataStore } from './accountTypes';
import { isSupabaseConfigured } from './supabaseClient';
import { supabaseStore } from './supabaseStore';
import { localStore } from './localStore';

/**
 * The one place that decides where user data lives:
 *   - Supabase project configured (VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY) -> Supabase
 *   - otherwise                                                               -> local demo mode
 */
export function getDataStore(): UserDataStore {
  return isSupabaseConfigured() ? supabaseStore : localStore;
}
