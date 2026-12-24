"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient, getCurrentUserContext } from "@/lib/supabase/server";
import { istDate, activeDeadlines } from "@/lib/deadlines";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PostingSchema = z.object({
  organization_id: z.string().regex(UUID_REGEX),
  title: z.string().min(3).max(140),
  posting_type: z.enum([
    "recruitment",
    "event",
    "workshop",
    "project_opening",
    "announcement",
  ]),
  summary: z.string().min(10).max(400),
  body: z.string().max(5000).optional().nullable(),
  apply_url: z.string().url().optional().or(z.literal("")).nullable(),
  location: z.string().max(120).optional().nullable(),
  event_date: z.string().optional().nullable(),
  deadline: z.iso.date()
    .refine((day) => day >= istDate())
    .or(z.literal(""))
    .nullish(),
  status: z.enum(["draft", "published", "closed"]),
});

type PostingFields = {
  title: string;
  posting_type: string;
  summary: string;
  apply_url: string;
  location: string;
  deadline: string;
  status: string;
};

export type PostingFormState = {
  error: string | null;
  values?: PostingFields;
  saved?: boolean;
};

export async function createPosting(
  _previous: PostingFormState,
  formData: FormData,
): Promise<PostingFormState> {
  const ctx = await getCurrentUserContext();

  if (!ctx) {
    return { error: "Please sign in again to create a post." };
  }

  function read(name: string) {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  }

  const values = {
    title: read("title"),
    posting_type: read("posting_type"),
    summary: read("summary"),
    apply_url: read("apply_url"),
    location: read("location"),
    deadline: read("deadline"),
    status: read("status"),
  };

  const result = PostingSchema.safeParse({
    ...values,
    organization_id: read("organization_id"),
    body: read("body") || null,
    event_date: read("event_date") || null,
    location: values.location || null,
  });

  if (!result.success) {
    const messages: Record<string, string> = {
      title: "Title must be 3–140 characters.",
      summary: "Summary must be 10–400 characters.",
      location: "Location must be 120 characters or fewer.",
      apply_url: "Enter a valid registration URL.",
      posting_type: "Choose a valid posting type.",
      status: "Choose a valid posting status.",
      deadline: "Deadline cannot be in the past. Choose today or a future date.",
    };

    const field = String(result.error.issues[0]?.path[0]);

    return {
      values,
      error: messages[field] ?? "Check the posting details and try again.",
    };
  }

  const input = result.data;

  const isAllowed =
    ctx.systemRole === "super_admin" ||
    ctx.clubMemberships.some(
      (m) => m.organization_id === input.organization_id,
    );

  if (!isAllowed) {
    return {
      values,
      error: "You cannot post for this organization.",
    };
  }

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("portal_postings").insert({
    ...input,
    created_by: ctx.userId,
    apply_url: input.apply_url || null,
    event_date: input.event_date || null,
    deadline: input.deadline ? `${input.deadline}T23:59:59.999+05:30` : null,
  });

  if (error) {
    return {
      values,
      error: "Could not save the post. Check the details and try again.",
    };
  }

  revalidatePath("/portal");
  revalidatePath("/dashboard");

  return { error: null, saved: true };
}

export async function updatePostingStatus(
  postingId: string,
  status: "draft" | "published" | "closed",
) {
  const ctx = await getCurrentUserContext();

  if (!ctx) throw new Error("Unauthorized");

  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("portal_postings")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", postingId);

  if (status === "published") {
    query = query.or(activeDeadlines());
  }

  const { error } = await query;

  if (error) throw new Error(error.message);

  revalidatePath("/portal");
  revalidatePath("/dashboard");
}

export async function deletePosting(postingId: string) {
  const ctx = await getCurrentUserContext();

  if (!ctx) throw new Error("Unauthorized");

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("portal_postings")
    .delete()
    .eq("id", postingId);

  if (error) throw new Error(error.message);

  revalidatePath("/portal");
  revalidatePath("/dashboard");
}
