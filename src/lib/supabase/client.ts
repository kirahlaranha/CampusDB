import { createBrowserClient } from "@supabase/ssr";

export const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();

export const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export function createSupabaseBrowserClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase configuration");
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
