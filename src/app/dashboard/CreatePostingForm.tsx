"use client";
import { istDate } from "@/lib/deadlines";

import { useActionState } from "react";
import {
  createPosting,
  type PostingFormState,
} from "@/app/actions/postings";
import { POSTING_TYPES, labels, BRANCH_TAGS, INTEREST_TAGS } from "@/lib/posting-tags";

import TagPicker from "./TagPicker";

const initial: PostingFormState = { error: null };

const fieldStyle = {
  padding: "10px 12px",
  border: "1px solid var(--control)",
  background: "var(--paper)",
  minWidth: 0,
};

const rowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
  gap: 12,
};

export default function CreatePostingForm({ organizationId, initialId, tagsEnabled }: {
  tagsEnabled: boolean;
  organizationId: string;
  initialId: string;
}){
  const [state, action, pending] = useActionState(
    createPosting,
    initial,
  );

  const values = state.values;

  return (
    <form action={action} style={{ maxWidth: 680 }}>
      <input
        type="hidden"
        name="id"
        value={state.nextId ?? values?.id ?? initialId}
      />
      <input
        type="hidden"
        name="organization_id"
        value={organizationId}
      />

      <fieldset
        disabled={pending}
        style={{
          display: "grid",
          gap: 16,
          border: 0,
          padding: 0,
          margin: 0,
          minWidth: 0,
        }}
      >
        <div style={rowStyle}>
          <input
            name="title"
            aria-label="Posting title"
            required
            minLength={3}
            maxLength={140}
            defaultValue={values?.title ?? ""}
            placeholder="Posting title (3–140 characters)"
            style={fieldStyle}
          />

          <select
            key={values?.posting_type ?? "initial-type"}
            name="posting_type"
            aria-label="Posting type"
            defaultValue={values?.posting_type ?? ""}
            required
            style={fieldStyle}
          >
            <option value="" disabled>Select posting type</option>
            {POSTING_TYPES.map((type) => (
              <option key={type} value={type}>{labels[type]}</option>
            ))}
          </select>
        </div>

        {tagsEnabled ? (
          <div key={state.nextId ?? values?.id ?? initialId} style={{display: "grid", gap: 10, minWidth: 0}}>
            <TagPicker name="branch_tags" label="Relevant branches" options={BRANCH_TAGS} initial={values?.branch_tags} />
            <TagPicker name="interest_tags" label="Interests" options={INTEREST_TAGS} initial={values?.interest_tags} />
          </div>
        ) : (
          <p style={{fontSize: 14, color: "var(--muted)"}}>
            Branch and interest tags will be available after the admin applies the posting tags migration.
          </p>
        )}

        <label style={{ display: "grid", gap: 6 }}>
          Summary (10–400 characters)

          <textarea
            name="summary"
            required
            minLength={10}
            maxLength={400}
            rows={3}
            defaultValue={values?.summary ?? ""}
            placeholder="Describe the event, open roles or eligibility"
            style={{ ...fieldStyle, font: "inherit" }}
          />
        </label>

        <div style={rowStyle}>
          <input
            name="apply_url"
            aria-label="Registration URL"
            type="url"
            placeholder="Registration URL (https://...)"
            defaultValue={values?.apply_url ?? ""}
            style={fieldStyle}
          />

          <input
            name="location"
            aria-label="Location"
            maxLength={120}
            placeholder="Location (e.g., AB5 204)"
            defaultValue={values?.location ?? ""}
            style={fieldStyle}
          />

          <input
            name="deadline"
            type="date"
            min={istDate()}
            aria-label="Deadline"
            defaultValue={values?.deadline ?? ""}
            style={fieldStyle}
          />
        </div>

        {state.error && (
          <p
            role="alert"
            style={{
              color: "var(--danger)",
              background: "var(--danger-bg)",
              border: "1px solid var(--danger-line)",
              padding: 12,
              borderRadius: 6,
              fontSize: 14,
            }}
          >
            {state.error}
          </p>
        )}

        {state.saved && (
          <p
            role="status"
            style={{
              color: "var(--success)",
              background: "var(--success-bg)",
              padding: 12,
              borderRadius: 6,
              fontSize: 14,
            }}
          >
            Posting saved successfully.
          </p>
        )}

        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <select
            key={values?.status ?? "initial-status"}
            name="status"
            aria-label="Posting status"
            defaultValue={values?.status ?? "published"}
            style={fieldStyle}
          >
            <option value="published">Publish Immediately</option>
            <option value="draft">Save as Draft</option>
          </select>

          <button
            type="submit"
            disabled={pending}
            className="btn-primary"
          >
            {pending ? "Saving..." : "Create Posting →"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
