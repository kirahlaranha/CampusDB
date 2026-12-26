"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient, getCurrentUserContext } from "@/lib/supabase/server";
import { istDate, activeDeadlines } from "@/lib/deadlines";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUCKET_PREFIX = `${process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()}/storage/v1/object/public/posting-banners/`;

const PostingSchema = z.object({
  id: z.string().regex(UUID_REGEX),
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
  banner_url: z
    .string()
    .url()
    .refine((val) => val.startsWith(BUCKET_PREFIX) && val.endsWith(".webp"), {
      message: "Invalid banner image URL.",
    })
    .optional()
    .or(z.literal(""))
    .nullable(),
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
  id: string;
  title: string;
  posting_type: string;
  summary: string;
  apply_url: string;
  location: string;
  deadline: string;
  status: string;
};

export type PostingFormState = {
  nextId?: string;
  error: string | null;
  values?: PostingFields;
  saved?: boolean;
};

function refreshPostings() {
  updateTag("public-postings");

  revalidatePath("/portal");
  revalidatePath("/dashboard");
}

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
    id: read("id"),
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
    banner_url: read("banner_url").trim() || null,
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
      banner_url: "Uploaded banner URL is invalid.",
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
    banner_url: input.banner_url || null,
    apply_url: input.apply_url || null,
    event_date: input.event_date || null,
    deadline: input.deadline ? `${input.deadline}T23:59:59.999+05:30` : null,
  });

  if (error?.code === "23505") {
    refreshPostings();

    return {
      error:
        "This request was already processed. Check your postings before creating another.",
      nextId: crypto.randomUUID(),
    };
  }

  if (error) {
    return {
      values,
      error: "Could not save the post. Check the details and try again.",
    };
  }

  refreshPostings();

  return { error: null, saved: true, nextId: crypto.randomUUID() };
}

const UpdatePostingSchema = PostingSchema.omit({
  id: true,
  organization_id: true,
});

export type EditPostingState = {
  error: string | null;
  saved?: boolean;
};

export async function updatePosting(
  id: string,
  organizationId: string,
  revision: number,
  previousBannerUrl: string | null,
  _previous: EditPostingState,
  formData: FormData,
): Promise<EditPostingState> {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return { error: "Please sign in again to edit this post." };
  }

  if (
    !UUID_REGEX.test(id) ||
    !UUID_REGEX.test(organizationId) ||
    !Number.isSafeInteger(revision) ||
    revision < 1
  ) {
    return { error: "Invalid post reference. Refresh the dashboard." };
  }

  const isAllowed =
    ctx.systemRole === "super_admin" ||
    ctx.clubMemberships.some((m) => m.organization_id === organizationId);

  if (!isAllowed) {
    return { error: "You are not authorized to edit this post." };
  }

  function read(name: string) {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  }

  const rawBanner = read("banner_url").trim() || null;

  const result = UpdatePostingSchema.safeParse({
    title: read("title"),
    posting_type: read("posting_type"),
    summary: read("summary"),
    banner_url: rawBanner,
    body: read("body") || null,
    apply_url: read("apply_url"),
    location: read("location") || null,
    event_date: read("event_date") || null,
    deadline: read("deadline"),
    status: read("status"),
  });

  if (!result.success) {
    const messages: Record<string, string> = {
      title: "Title must be 3–140 characters.",
      summary: "Summary must be 10–400 characters.",
      location: "Location must be 120 characters or fewer.",
      apply_url: "Enter a valid registration URL.",
      banner_url: "Uploaded banner URL is invalid.",
      posting_type: "Choose a valid posting type.",
      status: "Choose a valid posting status.",
      deadline: "Deadline cannot be in the past. Choose today or a future date.",
    };

    const field = String(result.error.issues[0]?.path[0]);
    return { error: messages[field] ?? "Check the posting details and try again." };
  }

  const input = result.data;
  const nextBannerUrl = input.banner_url || null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("portal_postings")
    .update({
      title: input.title,
      posting_type: input.posting_type,
      summary: input.summary,
      banner_url: nextBannerUrl,
      apply_url: input.apply_url || null,
      location: input.location || null,
      deadline: input.deadline ? `${input.deadline}T23:59:59.999+05:30` : null,
      status: input.status,
    })
    .eq("id", id)
    .eq("organization_id", organizationId)
    .eq("revision", revision)
    .select("id");

  if (error) {
    return { error: "Could not save changes. Check the details and try again." };
  }

  if (!data?.length) {
    return { error: "This post was updated elsewhere. Refresh before retrying." };
  }

  // Delete the old banner from Storage only after the DB update succeeds
  if (
    previousBannerUrl &&
    previousBannerUrl !== nextBannerUrl &&
    previousBannerUrl.startsWith(BUCKET_PREFIX)
  ) {
    const oldPath = previousBannerUrl.slice(BUCKET_PREFIX.length);
    await supabase.storage.from("posting-banners").remove([oldPath]);
  }

  refreshPostings();
  return { error: null, saved: true };
}


export async function changePosting(
  id: string,
  revision: number,
  _previous: string | null,
  form: FormData,
): Promise<string | null> {
  const ctx = await getCurrentUserContext();

  if (!ctx) {
    return "Please sign in again.";
  }

  const action = form.get("action");

  if (
    !UUID_REGEX.test(id) ||
    !Number.isSafeInteger(revision) ||
    revision < 1 ||
    (action !== "publish" && action !== "close" && action !== "delete")
  ) {
    return "Invalid request. Refresh the dashboard.";
  }

  const supabase = await createSupabaseServerClient();
  const table = supabase.from("portal_postings");

  let query =
    action === "delete"
      ? table.delete()
      : table.update({
        status: action === "publish" ? "published" : "closed",
      });

  query = query.eq("id", id).eq("revision", revision);

  if (ctx.systemRole !== "super_admin") {
    const ids = ctx.clubMemberships.map((m) => m.organization_id);

    if (!ids.length) {
      return "No club is assigned to your account.";
    }

    query = query.in("organization_id", ids);
  }

  if (action === "publish") {
    query = query.in("status", ["draft", "closed"]).or(activeDeadlines());
  } else if (action === "close") {
    query = query.eq("status", "published");
  }

  const { data, error } = await query.select("id, banner_url");

  if (error) {
    return "Could not confirm the change. Refresh before retrying.";
  }

  if (!data?.length) {
    return "This post changed, expired or is no longer available.";
  }

  if (action === "delete") {
    const deletedBannerUrl = data[0]?.banner_url;
    if (deletedBannerUrl && deletedBannerUrl.startsWith(BUCKET_PREFIX)) {
      const storagePath = deletedBannerUrl.slice(BUCKET_PREFIX.length);
      await supabase.storage.from("posting-banners").remove([storagePath]);
    }
  }

  refreshPostings();

  return null;
}
