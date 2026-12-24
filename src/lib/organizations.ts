import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Organization } from "@/types/organization";
import { supabaseUrl as url, supabaseAnonKey as key } from "@/lib/supabase/client";

// Keep credentials and database access out of components. Both routes use
// the same visibility rule, in addition to the database's row-level policy.
function publishedQuery() {
  if (!url || !key) {
    throw new Error("Provide both Supabase settings or leave both empty for demo mode.");
  }

  return createClient(url, key)
    .from("organizations")
    .select(
      `
      id, slug, name, mark, tag, description, about,
      directory_group, directory_subcategory, classification_display,
      focus_areas, activity_domains, website, contact, updated_date,
      source_info, verified_facts, evidence_category, is_sample, publication_ready
    `,
    )
    .eq("publication_ready", true);
}

export async function getOrganizations(): Promise<Organization[]> {

  const { data, error } = await publishedQuery().order("created_at");
  if (error) throw new Error("Missing Supabase configuration.", { cause: error });
  return data;
}

export async function getOrganizationBySlug(slug: string): Promise<Organization | null> {
  const { data, error } = await publishedQuery().eq("slug", slug).maybeSingle();
  if (error) throw new Error("Missing Supabase configuration.", { cause: error });
  return data;
}
