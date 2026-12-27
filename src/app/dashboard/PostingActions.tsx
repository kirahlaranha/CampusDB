"use client";

import { useActionState, useState } from "react";
import { changePosting } from "@/app/actions/postings";
import EditPostingForm, { type EditablePost } from "./EditPostingForm";

type Props = {
  post: EditablePost;
  tagsEnabled: boolean;
  published: boolean;
  expired: boolean;
};

export default function PostingActions({ post, published, expired, tagsEnabled }: Props) {
  const [editing, setEditing] = useState(false);
  const [error, submit, pending] = useActionState(
    changePosting.bind(null, post.id, post.revision),
    null,
  );

  if (error) {
    return (
      <p role="alert" style={{ color: "var(--danger)" }}>
        {error}{" "}
        <button onClick={() => window.location.reload()}>Refresh</button>
      </p>
    );
  }

  if (editing) {
    return (
      <EditPostingForm post={post} tagsEnabled={tagsEnabled} onClose={() => setEditing(false)} />
    );
  }

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <button type="button" onClick={() => setEditing(true)} disabled={pending} className="btn-secondary">
        Edit
      </button>
      <form action={submit} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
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
    </div>
  );
}
