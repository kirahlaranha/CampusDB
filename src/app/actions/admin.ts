"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient, getCurrentUserContext } from "@/lib/supabase/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireSuperAdmin() {
  const ctx = await getCurrentUserContext();
  if (!ctx || ctx.systemRole !== "super_admin") {
    throw new Error("Forbidden: Super Admin access required.");
  }
  return ctx;
}

const AssignHeadSchema = z.object({
  email: z.string().email(),
  organizationId: z.string().regex(UUID_REGEX, "Please select a valid organization."),
});

export async function assignClubHead(rawInput: z.infer<typeof AssignHeadSchema>) {
  const admin = await requireSuperAdmin();
  const { email, organizationId } = AssignHeadSchema.parse(rawInput);

  const supabase = await createSupabaseServerClient();
  const { data: targetProfile, error: profileErr } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (profileErr || !targetProfile) {
    throw new Error("No user found with that email. Create their user in Supabase Auth first.");
  }

  const { error } = await supabase.from("club_memberships").upsert(
    {
      user_id: targetProfile.id,
      organization_id: organizationId,
      role: "head",
      assigned_by: admin.userId,
    },
    { onConflict: "user_id,organization_id" }
  );

  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}

export async function revokeClubHead(membershipId: string) {
  await requireSuperAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("club_memberships").delete().eq("id", membershipId);

  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}

export async function toggleOrganizationPublished(organizationId: string, publicationReady: boolean) {
  await requireSuperAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("organizations")
    .update({ publication_ready: publicationReady, updated_date: new Date().toISOString() })
    .eq("id", organizationId);

  if (error) {
    throw new Error(error.message);
  }

  updateTag("public-organizations");
  revalidatePath("/");
  revalidatePath("/organizations");
  revalidatePath("/admin");
  revalidatePath("/portal");
}
