import "server-only";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

export async function createSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Read-only inside Server Components; src/proxy.ts handles cookie refresh.
        }
      },
    },
  });
}

export interface CurrentUserContext {
  userId: string;
  email: string;
  fullName: string | null;
  systemRole: "club_head" | "super_admin";
  clubMemberships: Array<{
    organization_id: string;
    role: "head";
    organization: { id: string; slug: string; name: string; mark: string | null } | null;
  }>;
}

export async function getCurrentUserContext(): Promise<CurrentUserContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase
      .from("profiles")
      .select("email, full_name, system_role")
      .eq("id", user.id)
      .single(),
    supabase
      .from("club_memberships")
      .select("organization_id, role, organization:organizations(id, slug, name, mark)")
      .eq("user_id", user.id),
  ]);

  if (!profile) return null;

  return {
    userId: user.id,
    email: profile.email,
    fullName: profile.full_name,
    systemRole: profile.system_role as "club_head" | "super_admin",
    clubMemberships: (memberships ?? []) as unknown as CurrentUserContext["clubMemberships"],
  };
}
