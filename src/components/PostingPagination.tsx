import Link from "next/link";
import { postingPageHref } from "@/lib/posting-tags";

export const PAGE_SIZE = 12;
export type PostingPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export function postingPage(value: string | string[] | undefined) {
  const n = typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : 1;
  const page = Number.isSafeInteger(n * PAGE_SIZE) ? n : 1;
  const from = (page - 1) * PAGE_SIZE;
  return { page, from, to: from + PAGE_SIZE - 1 };
}

type Props = {
  path: "/portal" | "/dashboard";
  page: number;
  hasNext: boolean;
  filters?: Record<string, string>;
};

export default function PostingPagination({ path, page, hasNext, filters }: Props) {
  if (page === 1 && !hasNext) return null;
  return (
    <nav aria-label="Posting pages" className="pagination">
      {page > 1 && (
        <Link href={postingPageHref(path, page - 1, filters)} prefetch={false}>← Previous</Link>
      )}
      <span aria-current="page">Page {page}</span>
      {hasNext && (
        <Link href={postingPageHref(path, page + 1, filters)} prefetch={false}>Next →</Link>
      )}
    </nav>
  );
}
