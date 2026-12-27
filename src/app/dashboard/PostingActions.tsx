"use client";

import { useActionState } from "react";
import { changePosting } from "@/app/actions/postings";

type Props = {
  id: string;
  revision: number;
  published: boolean;
  expired: boolean;
};

export default function PostingActions({ id, revision, published, expired}: Props) {
  const [error, submit, pending] = useActionState(
    changePosting.bind(null, id, revision),
    null,
  );

  if (error) {
    return (
      <p role="alert" style={{ color: "var(--danger)" }}>
        {error}{" "}
        <button onClick={() => window.location.reload()}>
          Refresh
        </button>
      </p>
    );
  }

  return (
    <form
      action={submit}
      style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
    >
      {(published || !expired) && (
        <button
          name="action"
          value={published ? "close" : "publish"}
          disabled={pending}
          className="btn-secondary"
        >
          {published ? "Close" : "Publish"}
        </button>
      )}

      <button
        name="action"
        value="delete"
        disabled={pending}
        style={{
          padding: "8px 12px",
          border: "1px solid var(--danger-line)",
          background: "var(--danger-bg)",
          color: "var(--danger)",
          cursor: "pointer",
          fontWeight: 700,
          fontSize: 12,
        }}
      >
        Delete
      </button>
    </form>
  );
}
