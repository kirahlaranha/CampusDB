import PostingTags from "@/components/PostingTags";
import { missingTags } from "@/lib/posting-tags";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getCurrentUserContext } from "@/lib/supabase/server";
import PostingActions from "./PostingActions";
import CreatePostingForm from "./CreatePostingForm";
import { isExpired } from "@/lib/deadlines";
import PostingPagination, { postingPage, type PostingPageProps } from "@/components/PostingPagination";

export default async function ClubHeadDashboardPage({ searchParams, }: PostingPageProps) {
  const ctx = await getCurrentUserContext();
  if (!ctx) redirect("/login?next=/dashboard");

  const membership = ctx.clubMemberships[0];
  if (!membership && ctx.systemRole !== "super_admin") {
    return (
      <div className="container" style={{paddingBlock: 64}}>
        <h1 style={{fontSize: 24, fontWeight: 900, marginBottom: 12}}>No Club Handle Assigned</h1>
        <p style={{fontSize: 15, color: "var(--muted)"}}>
          Your account (<strong>{ctx.email}</strong>) has no organization assigned yet. Ask a CampusDB admin to assign
          your club handle.
        </p>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const orgId = membership?.organization_id;

  const {page, from, to} = postingPage(
    (await searchParams).page,
  );

  const fields = "id, title, posting_type, summary, status, deadline, revision";
  type Row = {
    id: string; title: string; posting_type: string; summary: string; status: string;
    deadline: string | null; revision: number; branch_tags?: string[]; interest_tags?: string[];
  };
  function readPosts(withTags: boolean) {
    const query = supabase.from("portal_postings")
      .select(withTags ? fields + ", branch_tags, interest_tags" : fields, { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);
    if (orgId) query.eq("organization_id", orgId);
    return query.overrideTypes<Row[], { merge: false }>();
  }
  const first = await readPosts(true);
  const tagsEnabled = !missingTags(first.error);
  const { data: postings, count, error } = tagsEnabled ? first : await readPosts(false);

  if (
    page > 1 &&
    (error?.code === "PGRST103" || postings?.length === 0)
  ) {
    redirect("/dashboard#postings");
  }

  if (error) {
    throw new Error("Could not load dashboard postings.", {
      cause: error,
    });
  }

  return (
    <div className="container" style={{paddingBlock: "48px 96px"}}>
      <header style={{marginBottom: 36, borderBottom: "1px solid var(--line)", paddingBottom: 24}}>
        <p style={{
          color: "var(--accent)",
          fontSize: 12,
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: 1,
          marginBottom: 8
        }}>
          CLUB HANDLE DASHBOARD
        </p>
        <h1 style={{fontSize: 32, fontWeight: 900, marginBottom: 8}}>
          {membership?.organization?.name || "All Clubs (Super Admin View)"}
        </h1>
        <p style={{fontSize: 14, color: "var(--muted)"}}>
          Publish recruitment, workshops, events and announcements to Posts.
        </p>
      </header>

      {orgId && (
        <section style={{background: "var(--surface)", border: "1px solid var(--line)", padding: 24, marginBottom: 48}}>
          <h2 style={{fontSize: 20, fontWeight: 800, marginBottom: 16}}>Create New Posting</h2>
          <CreatePostingForm tagsEnabled={tagsEnabled} key={orgId} organizationId={orgId} initialId={crypto.randomUUID()}/>
        </section>
      )}

      <section id="postings">
        <h2 style={{fontSize: 20, fontWeight: 800, marginBottom: 16}}>Postings ({count ?? postings.length})</h2>
        <div style={{display: "flex", flexDirection: "column", gap: 12}}>
          {(postings ?? []).map((post) => (
            <div
              key={post.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
                padding: 16,
                border: "1px solid var(--line)",
                background: "var(--paper)",
                flexWrap: "wrap",
              }}
            >
              <div>
              <span
                style={{fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "var(--accent)", marginRight: 8}}>
                <span style={{color: isExpired(post.deadline) ? "var(--danger)" : "inherit"}}>
                  [{isExpired(post.deadline) ? "expired" : post.status}]
                </span>
                {" "}
                <PostingTags type={post.posting_type} branches={post.branch_tags} interests={post.interest_tags} />
              </span>
                <strong style={{fontSize: 16}}>{post.title}</strong>
                <p style={{fontSize: 13, color: "var(--muted)", marginTop: 4}}>{post.summary}</p>
              </div>

              <PostingActions
                id={post.id}
                revision={post.revision}
                published={post.status === "published"}
                expired={isExpired(post.deadline)}
              />

            </div>
          ))}
        </div>

        <PostingPagination
          path="/dashboard"
          page={page}
          hasNext={(count ?? 0) > to + 1}
        />

      </section>
    </div>
  );
}
