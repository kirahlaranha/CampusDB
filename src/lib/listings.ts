import "server-only";
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { activeDeadlines } from "./deadlines";
import { groupOf } from "./filters";
import { missingTags } from "./posting-tags";
import { supabaseUrl as url, supabaseAnonKey as key } from "./supabase/client";

const fields = "id,title,posting_type,summary,banner_url,apply_url,location,deadline,organization:organizations!inner(name,mark,slug,directory_group,classification_display)";
const batchSize = 200;
type Club = {
  name: string;
  mark: string | null;
  slug: string;
  directory_group: string | null;
  classification_display: string | null;
};
type PublicPost = {
  id: string;
  title: string;
  posting_type: string;
  summary: string;
  banner_url: string | null;
  location: string | null;
  deadline: string | null;
  apply_url: string | null;
  branch_tags?: string[];
  interest_tags?: string[];
  organization: Club;
};

// Only public, active rows enter the shared cache. One cache per batch, not per search.
const loadBatch = unstable_cache(
  async (deadlines: string, offset: number, withTags: boolean) => {
    if (!url || !key) throw new Error("Missing Supabase configuration.");
    const client = createClient(url, key);
    function read(tags: boolean) {
      return client.from("portal_postings")
        .select(tags ? fields + ",branch_tags,interest_tags" : fields, { count: "exact" })
        .eq("status", "published")
        .or(deadlines)
        .eq("organization.publication_ready", true)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + batchSize - 1)
        .overrideTypes<(Omit<PublicPost, "organization"> & { organization: Club | Club[] })[], { merge: false }>();
    }
    let tags = withTags;
    let response = await read(tags);
    if (tags && missingTags(response.error)) {
      tags = false;
      response = await read(false);
    }
    const { data, error, count } = response;
    if (offset > 0 && error?.code === "PGRST103") return { rows: [], tags, count: 0 };
    if (error) throw new Error("Could not load public postings.", { cause: error });
    return { rows: data, tags, count };
  },
  ["public-listings-v3", url ?? ""],
  { tags: ["public-postings", "public-organizations"], revalidate: 60 },
);

export async function getListings() {
  const deadlines = activeDeadlines();
  const all = new Map<string, PublicPost>();
  let offset = 0;
  let tags = true;
  while (true) {
    const batch = await loadBatch(deadlines, offset, tags);
    tags = batch.tags;
    for (const post of batch.rows) {
      const organization = Array.isArray(post.organization) ? post.organization[0] : post.organization;
      if (organization) all.set(post.id, { ...post, organization });
    }
    offset += batch.rows.length;
    if (!batch.rows.length || (batch.count !== null ? offset >= batch.count : batch.rows.length < batchSize)) break;
  }
  const rows = Array.from(all.values(), (post) => ({
    ...post,
    organization: { ...post.organization, group: groupOf(post.organization) },
  }));
  return { rows, tags };
}
