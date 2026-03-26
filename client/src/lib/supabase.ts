import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

function createSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

const _supabase = createSupabaseClient();

export const supabase = _supabase ?? ({
  auth: {
    resetPasswordForEmail: async () => ({ data: {}, error: null }),
    signInWithPassword: async () => ({ data: { session: null, user: null }, error: { message: "Supabase not configured" } }),
    signUp: async () => ({ data: { session: null, user: null }, error: { message: "Supabase not configured" } }),
    updateUser: async () => ({ data: {}, error: { message: "Supabase not configured" } }),
    signOut: async () => ({ error: null }),
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
  },
} as unknown as SupabaseClient);
