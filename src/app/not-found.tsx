import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container page">
      <h1>Page not found</h1>
      <p>This page or organization is unavailable.</p>
      <Link className="button" href="/organizations">
        Back to directory
      </Link>
    </section>
  );
}
