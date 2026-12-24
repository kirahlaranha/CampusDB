"use client";

export default function ErrorPage() {
  return (
    <section className="container page" role="alert">
      <h1>We couldn’t load the directory</h1>
      <p>Please try again in a moment.</p>
      <button className="button" onClick={() => window.location.reload()}>
        Try again
      </button>
    </section>
  );
}
