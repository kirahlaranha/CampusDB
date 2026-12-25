import Link from "next/link";

export const PAGE_SIZE = 12;

export type PostingPageProps = {
  searchParams: Promise<{
    page?: string | string[];
  }>;
};

export function postingPage(
  value: string | string[] | undefined,
) {
  const n =
    typeof value === "string" && /^[1-9]\d*$/.test(value)
      ? Number(value)
      : 1;

  const page = Number.isSafeInteger(n * PAGE_SIZE) ? n : 1;

  const from = (page - 1) * PAGE_SIZE;

  return {
    page,
    from,
    to: from + PAGE_SIZE - 1,
  };
}

type Props = {
  path: "/portal" | "/dashboard";
  page: number;
  hasNext: boolean;
};

export default function PostingPagination({
                                            path,
                                            page,
                                            hasNext,
                                          }: Props) {
  if (page === 1 && !hasNext) return null;

  function href(n: number) {
    return `${path}${n === 1 ? "" : `?page=${n}`}#postings`;
  }

  return (
    <nav
      aria-label="Posting pages"
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 20,
        flexWrap: "wrap",
        marginTop: 24,
      }}
    >
      {page > 1 && (
        <Link href={href(page - 1)} prefetch={false}>
          ← Previous
        </Link>
      )}

      <span aria-current="page">
        Page {page}
      </span>

      {hasNext && (
        <Link href={href(page + 1)} prefetch={false}>
          Next →
        </Link>
      )}
    </nav>
  );
}
