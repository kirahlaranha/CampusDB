"use client";

import { useActionState, useState } from "react";
import { changePosting } from "@/app/actions/postings";
import EditPostingForm, { type EditablePost } from "./EditPostingForm";

type Props = {
  post: EditablePost;
  published: boolean;
  expired: boolean;
};

export default function PostingActions({ post, published, expired }: Props) {
  const [editing, setEditing] = useState(false);
  const [error, submit, pending] = useActionState(
    changePosting.bind(null, post.id, post.revision),
    null,
  );

  if (error) {
    return (
      <p role="alert" style={{ color: "#8B0000" }}>
        {error}{" "}
        <button onClick={() => window.location.reload()}>Refresh</button>
      </p>
    );
  }

  return (
    <>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button
          type="button"
          onClick={() => setEditing((prev) => !prev)}
          disabled={pending}
          className="btn-secondary"
        >
          {editing ? "Close Editor" : "Edit"}
        </button>

        <form action={submit} style={{ display: "flex", gap: 8 }}>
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
              border: "1px solid #FFA8A8",
              background: "#FFF5F5",
              color: "#C92A2A",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 12,
            }}
          >
            Delete
          </button>
        </form>
      </div>

      {editing && (
        <EditPostingForm
          key={`${post.id}-${post.revision}`}
          post={post}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}
