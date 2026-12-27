import { redirect } from "next/navigation";
import Link from "next/link";
import { groups } from "@/lib/filters";
import { getListings } from "@/lib/listings";
import { parseListingFilters, filterListings, postingPageHref, displayType } from "@/lib/posting-tags";
import PostingPagination, { postingPage, type PostingPageProps } from "@/components/PostingPagination";
import BannerLightbox from "@/components/BannerLightbox";
import PostingTags from "@/components/PostingTags";
import ListingControls from "./ListingControls";
import styles from "./portal.module.css";

export const metadata = { title: "Posts | CampusDB" };

export default async function PostsPage({ searchParams }: PostingPageProps) {
  const params = await searchParams;
  const filters = parseListingFilters(params, groups);
  const { page, from, to } = postingPage(params.page);
  const { rows, tags } = await getListings();
  const clubs = new Map(rows.map(({ organization }) => [organization.slug, organization.name]));
  const organizations = Array.from(clubs.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  if (!tags) filters.branch = filters.interest = "";
  const matches = filterListings(rows, filters);
  if (page > 1 && from >= matches.length) redirect(postingPageHref("/portal", 1, filters));
  const posts = matches.slice(from, to + 1);

  return (
    <section className={`container ${styles.page}`}>
      <header className={styles.header}>
        <p className="eyebrow">Posts · MIT Manipal</p>
        <h1>Current Listings</h1>
        <p>Recruitment, workshops, events and announcements from MIT Manipal student organizations.</p>
      </header>
      <ListingControls key={JSON.stringify(filters)} filters={filters} organizations={organizations}
        groups={groups} tags={tags} />
      <div className={styles.results} id="postings">
        <p role="status">
          {matches.length ? `Showing ${from + 1}–${from + posts.length} of ${matches.length}` : "0"} {matches.length === 1 ? "post" : "posts"}
        </p>
      </div>
      {posts.length ? (
        <div className={styles.grid}>
          {posts.map((post) => {
            const org = post.organization;
            const type = displayType(post.posting_type);
            return (
              <article key={post.id} className={styles.card}>
                {post.banner_url && (
                  <div style={{ position: "relative", width: "100%" }}>
                    <BannerLightbox src={post.banner_url} alt={`${post.title} banner`}/>
                    <span style={{
                      position: "absolute",
                      bottom: "8px",
                      right: "8px",
                      background: "rgba(0, 0, 0, 0.75)",
                      color: "white",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 500,
                      pointerEvents: "none",
                      zIndex: 1,
                    }}>
                      ⛶ Click to expand
                    </span>
                  </div>
                )}
                <Link className={styles.club} href={`/organizations/${org.slug}`} prefetch={false}>
                  {org.name}
                </Link>
                <PostingTags type={type} branches={post.branch_tags} interests={post.interest_tags} />
                <h2>{post.title}</h2>
                <p className={styles.summary}>{post.summary}</p>
                {post.location && <p className={styles.venue}><strong>Venue</strong> · {post.location}</p>}
                {post.deadline && (
                  <p className={styles.deadline}>
                    Deadline · <time dateTime={post.deadline}>{new Date(post.deadline).toLocaleDateString("en-IN", {
                      dateStyle: "medium", timeZone: "Asia/Kolkata",
                    })}</time>
                  </p>
                )}
                {post.apply_url && (
                  <a className="btn-primary" href={post.apply_url} target="_blank" rel="noreferrer">
                    {type === "recruitment" ? "Apply" : type === "announcement" ? "View details" : "Register"} ↗
                  </a>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className={styles.empty}>
          <h2>{rows.length ? "No matching posts" : "No active posts yet"}</h2>
          {rows.length ? <Link href="/portal">Clear all filters</Link> : <p>New posts will appear here when clubs publish them.</p>}
        </div>
      )}
      <PostingPagination path="/portal" page={page} hasNext={matches.length > to + 1} filters={filters} />
    </section>
  );
}
