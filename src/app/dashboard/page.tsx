import { redirect } from "next/navigation";
import { createSupabaseServerClient, getCurrentUserContext } from "@/lib/supabase/server";
import PostingActions from "./PostingActions";
import CreatePostingForm from "./CreatePostingForm";
import { isExpired } from "@/lib/deadlines";
import PostingPagination, { postingPage, type PostingPageProps } from "@/components/PostingPagination";

export default async function ClubHeadDashboardPage({ searchParams, }: PostingPageProps) {
  {
    const ctx = await getCurrentUserContext();
    if (!ctx) redirect("/login?next=/dashboard");

    const membership = ctx.clubMemberships[0];
    if (!membership && ctx.systemRole !== "super_admin") {
      return (
        <div className="container" style={{paddingBlock: 64}}>
          <h1 style={{fontSize: 24, fontWeight: 900, marginBottom: 12}}>No Club Handle Assigned</h1>
          <p style={{fontSize: 15, color: "#495057"}}>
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

    const query = supabase
      .from("portal_postings")
      .select(
        "id, title, posting_type, summary, status, deadline, revision",
        { count: "exact" },
      )
      .order("created_at", {ascending: false})
      .order("id", {ascending: false})
      .range(from, to);

    const {data: postings, count, error} = orgId
      ? await query.eq("organization_id", orgId)
      : await query;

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
    await query;

    return (
      <div className="container" style={{paddingBlock: "48px 96px"}}>
        <header style={{marginBottom: 36, borderBottom: "1px solid #DEE2E6", paddingBottom: 24}}>
          <p style={{
            color: "#E8590C",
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
          <p style={{fontSize: 14, color: "#495057"}}>
            Publish recruitment drives, workshops, and announcements directly to the student portal.
          </p>
        </header>

        {orgId && (
          <section style={{background: "#F8F9FA", border: "1px solid #DEE2E6", padding: 24, marginBottom: 48}}>
            <h2 style={{fontSize: 20, fontWeight: 800, marginBottom: 16}}>Create New Posting</h2>
            <CreatePostingForm key={orgId} organizationId={orgId} initialId={crypto.randomUUID()}/>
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
                  border: "1px solid #DEE2E6",
                  background: "#FFFFFF",
                  flexWrap: "wrap",
                }}
              >
                <div>
                <span
                  style={{fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "#E8590C", marginRight: 8}}>
                  <span style={{color: isExpired(post.deadline) ? "#8B0000" : "inherit"}}>
                    [{isExpired(post.deadline) ? "expired" : post.status}]
                  </span>
                  {" "}
                  {post.posting_type}
                </span>
                  <strong style={{fontSize: 16}}>{post.title}</strong>
                  <p style={{fontSize: 13, color: "#495057", marginTop: 4}}>{post.summary}</p>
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
}

