import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { redirect } from "next/navigation";

import PostingPagination, {
  PAGE_SIZE,
  postingPage,
  type PostingPageProps,
} from "@/components/PostingPagination";

import {
  supabaseUrl as url,
  supabaseAnonKey as key,
} from "@/lib/supabase/client";

import { activeDeadlines } from "@/lib/deadlines";

const getPublicPostings = unstable_cache(
  async (deadlines: string, from: number, to: number) => {
    if (!url || !key) {
      throw new Error("Missing Supabase configuration.");
    }

    const { data, error } = await createClient(url, key)
      .from("portal_postings")
      .select(`
        id, title, posting_type, summary,
        apply_url, location, deadline,
        organization:organizations!inner(name, mark)
      `)
      .eq("status", "published")
      .or(deadlines)
      .eq("organization.publication_ready", true)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to + 1);

    if (from > 0 && error?.code === "PGRST103") {
      return [];
    }

    if (error) {
      throw new Error("Could not load public postings.", {
        cause: error,
      });
    }

    return data;
  },
  ["portal", url ?? ""],
  {
    tags: ["public-postings", "public-organizations"],
    revalidate: 60,
  },
);

export default async function StudentPortalPage({
                                                  searchParams,
                                                }: PostingPageProps) {
  const { page, from, to } = postingPage(
    (await searchParams).page,
  );

  const rows = await getPublicPostings(
    activeDeadlines(),
    from,
    to,
  );

  if (page > 1 && rows.length === 0) {
    redirect("/portal");
  }

  const postings = rows.slice(0, PAGE_SIZE);

  return (
    <div id="postings" className="container" style={{ paddingBlock: "48px 96px" }}>
      <header style={{ marginBottom: 36, borderBottom: "1px solid #DEE2E6", paddingBottom: 24 }}>
        <p style={{ color: "#E8590C", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
          STUDENT PORTAL • MIT MANIPAL
        </p>
        <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>Campus Postings & Recruitments</h1>
        <p style={{ fontSize: 15, color: "#495057" }}>
          Live board recruitments, workshops, and announcements published by MIT Manipal student organizations.
        </p>
      </header>

      {postings && postings.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
          {postings.map((post) => {
            const org = Array.isArray(post.organization) ? post.organization[0] : post.organization;
            return (
              <article
                key={post.id}
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #DEE2E6",
                  borderTop: "4px solid #E8590C",
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "#E8590C" }}>
                    {post.posting_type.replace("_", " ")}
                  </span>
                  {org && (
                    <span style={{ fontSize: 11, fontWeight: 700, background: "#F1F3F5", padding: "2px 8px" }}>
                      {org.mark || org.name}
                    </span>
                  )}
                </div>

                <h2 style={{ fontSize: 18, fontWeight: 800, color: "#212529" }}>{post.title}</h2>
                <p style={{ fontSize: 14, color: "#495057", lineHeight: 1.55 }}>{post.summary}</p>

                {post.location && (
                  <p style={{ fontSize: 12, color: "#65717C" }}>
                    <strong>Venue:</strong> {post.location}
                  </p>
                )}

                {post.deadline && (
                  <p style={{ fontSize: 12, color: "#C92A2A", fontWeight: 700 }}>
                    Deadline: {new Date(post.deadline).toLocaleDateString("en-IN", {
                    dateStyle: "medium",
                    timeZone: "Asia/Kolkata",
                  })}
                  </p>
                )}

                {post.apply_url && (
                  <a
                    href={post.apply_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary"
                    style={{ marginTop: "auto", justifyContent: "center" }}
                  >
                    Apply / Register ↗
                  </a>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div style={{ padding: 48, border: "2px dashed #DEE2E6", textAlign: "center", background: "#F8F9FA" }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>No active postings yet</h2>
          <p style={{ fontSize: 14, color: "#65717C" }}>
            Club recruitments, workshops, and project openings will appear here as soon as club heads publish them.
          </p>
        </div>
      )}

      <PostingPagination
        path="/portal"
        page={page}
        hasNext={rows.length > PAGE_SIZE}
      />

    </div>
  );
}

