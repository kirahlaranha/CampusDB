import "server-only";
import { unstable_cache } from "next/cache";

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

async function loadFeaturedOrganizations(): Promise<{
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

async function loadOrganizations(): Promise<DirectoryEntry[]> {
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

async function loadOrganizationBySlug(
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

const tags = ["public-organizations"];

export const getFeaturedOrganizations = unstable_cache(
  loadFeaturedOrganizations,
  ["featured", url ?? "", cards],
  {
    tags,
    revalidate: 3600,
  },
);

export const getOrganizations = unstable_cache(
  loadOrganizations,
  ["directory", url ?? "", directory],
  {
    tags,
    revalidate: 1800,
  },
);

export const getOrganizationBySlug = unstable_cache(
  loadOrganizationBySlug,
  ["profile", url ?? "", profile],
  {
    tags,
    revalidate: 3600,
  },
);
