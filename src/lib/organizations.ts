import "server-only";

import { createClient } from "@supabase/supabase-js";

import {
  supabaseUrl as url,
  supabaseAnonKey as key,
} from "@/lib/supabase/client";

import type {
  Organization,
  OrganizationCard,
  DirectoryEntry,
} from "@/types/organization";

const cards =
  "id,slug,name,description,directory_group,classification_display,is_sample";

const directory =
  `${cards},mark,tag,directory_subcategory,focus_areas,activity_domains` as const;

const profile =
  `${directory},about,website,contact,updated_date,source_info,verified_facts,evidence_category,publication_ready` as const;

function publishedQuery<T extends string>(
  fields: T,
  count?: "exact",
) {
  if (!url || !key) {
    throw new Error("Missing Supabase configuration.");
  }

  return createClient(url, key)
    .from("organizations")
    .select(fields, { count })
    .eq("publication_ready", true);
}

export async function getFeaturedOrganizations(): Promise<{
  featured: OrganizationCard[];
  total: number | null;
}> {
  const { data, count, error } = await publishedQuery(
    cards,
    "exact",
  )
    .order("created_at")
    .order("id")
    .limit(4);

  if (error) {
    throw new Error("Could not load featured organizations.", {
      cause: error,
    });
  }

  return {
    featured: data,
    total: count,
  };
}

export async function getOrganizations(): Promise<DirectoryEntry[]> {
  const { data, error } = await publishedQuery(directory)
    .order("created_at")
    .order("id");

  if (error) {
    throw new Error("Could not load the directory.", {
      cause: error,
    });
  }

  return data;
}

export async function getOrganizationBySlug(
  slug: string,
): Promise<Organization | null> {
  const { data, error } = await publishedQuery(profile)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error("Could not load the organization.", {
      cause: error,
    });
  }

  return data;
}
