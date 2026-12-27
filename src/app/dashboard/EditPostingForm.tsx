"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { updatePosting, type EditPostingState } from "@/app/actions/postings";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { compressImageToWebP } from "@/lib/image-compress";
import { istDate } from "@/lib/deadlines";
import { BRANCH_TAGS, displayType, INTEREST_TAGS, labels, POSTING_TYPES } from "@/lib/posting-tags";
import TagPicker from "./TagPicker";

export interface EditablePost {
  id: string;
  organization_id: string;
  title: string;
  posting_type: string;
  branch_tags?: string[];
  interest_tags?: string[];
  summary: string;
  banner_url: string | null;
  apply_url: string | null;
  location: string | null;
  deadline: string | null;
  status: string;
  revision: number;
}

const initial: EditPostingState = { error: null };

const fieldStyle: React.CSSProperties = {
  padding: "9px 12px",
  border: "1px solid var(--control)",
  background: "var(--paper)",
  minWidth: 0,
  fontSize: 14,
};

const rowStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
  gap: 12,
};

export default function EditPostingForm({ post, onClose, tagsEnabled }: {
  tagsEnabled: boolean;
  post: EditablePost;
  onClose: () => void;
}) {
  const boundAction = updatePosting.bind(
    null,
    post.id,
    post.organization_id,
    post.revision,
    post.banner_url,
  );
  const [state, action, pending] = useActionState(boundAction, initial);

  const [bannerUrl, setBannerUrl] = useState<string>(post.banner_url ?? "");
  const [tempUploadedPath, setTempUploadedPath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.saved) {
      onClose();
    }
  }, [state.saved, onClose]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploading(true);

    try {
      const supabase = createSupabaseBrowserClient();

      const webpBlob = await compressImageToWebP(file);
      const path = `${post.organization_id}/${post.id}-${Date.now()}.webp`;

      const { error: uploadErr } = await supabase.storage
        .from("posting-banners")
        .upload(path, webpBlob, {
          contentType: "image/webp",
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadErr) throw uploadErr;

      const { data } = supabase.storage.from("posting-banners").getPublicUrl(path);
      setTempUploadedPath(path);
      setBannerUrl(data.publicUrl);

      // Clean up any prior unsubmitted replacement during this edit session
      if (tempUploadedPath) {
        await supabase.storage.from("posting-banners").remove([tempUploadedPath]);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not upload banner.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveBanner() {
    if (tempUploadedPath) {
      const supabase = createSupabaseBrowserClient();
      await supabase.storage.from("posting-banners").remove([tempUploadedPath]);
      setTempUploadedPath(null);
    }
    setBannerUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleCancel() {
    // Discard unsubmitted replacement file so the live post's original banner stays untouched
    if (tempUploadedPath) {
      const supabase = createSupabaseBrowserClient();
      await supabase.storage.from("posting-banners").remove([tempUploadedPath]);
    }
    onClose();
  }

  return (
    <form
      action={action}
      style={{
        marginTop: 16,
        paddingTop: 16,
        borderTop: "1px solid var(--line)",
        background: "var(--surface)",
        padding: 16,
        width: "100%",
        minWidth: 0,
      }}
    >
      <input type="hidden" name="banner_url" value={bannerUrl} />

      <fieldset
        disabled={pending || uploading}
        style={{ display: "grid", gap: 14, minWidth: 0, border: 0, padding: 0, margin: 0 }}
      >
        <div style={rowStyle}>
          <input
            name="title"
            aria-label="Posting title"
            required
            minLength={3}
            maxLength={140}
            defaultValue={post.title}
            placeholder="Posting title"
            style={fieldStyle}
          />
          <select
            name="posting_type"
            aria-label="Posting type"
            required
            defaultValue={displayType(post.posting_type)}
            style={fieldStyle}
          >
            {POSTING_TYPES.map((type) => (
              <option key={type} value={type}>{labels[type]}</option>
            ))}
          </select>
        </div>

        {tagsEnabled && (
          <>
            <input type="hidden" name="tags_enabled" value="yes" />
            <TagPicker name="branch_tags" label="Relevant branches" options={BRANCH_TAGS} initial={post.branch_tags} />
            <TagPicker name="interest_tags" label="Interests" options={INTEREST_TAGS} initial={post.interest_tags} />
          </>
        )}

        <textarea
          name="summary"
          aria-label="Summary"
          required
          minLength={10}
          maxLength={400}
          rows={3}
          defaultValue={post.summary}
          style={{ ...fieldStyle, font: "inherit" }}
        />

        <div style={{ display: "grid", gap: 8 }}>
          <label style={{ fontSize: 13, fontWeight: 700 }}>
            Banner Image{" "}
            <span style={{ fontWeight: 400, color: "var(--muted)" }}>
              (Replace or remove • WebP ≤ 512 KB)
            </span>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            aria-label="Banner image"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            style={{ ...fieldStyle, padding: "7px 10px" }}
          />

          {uploading && (
            <p style={{ fontSize: 12, color: "var(--accent)", fontWeight: 700 }}>
              Compressing & uploading new banner...
            </p>
          )}

          {uploadError && (
            <p style={{ fontSize: 12, color: "var(--danger)", fontWeight: 700 }}>{uploadError}</p>
          )}

          {bannerUrl && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerUrl}
                alt="Post banner preview"
                style={{
                  width: 180, maxWidth: "100%",
                  aspectRatio: "16 / 9",
                  objectFit: "cover",
                  border: "1px solid var(--line)",
                }}
              />
              <button
                type="button"
                onClick={handleRemoveBanner}
                style={{
                  padding: "6px 10px",
                  border: "1px solid var(--danger-line)",
                  background: "var(--danger-bg)",
                  color: "var(--danger)",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Remove Banner
              </button>
            </div>
          )}
        </div>

        <div style={rowStyle}>
          <input
            name="apply_url"
            type="url"
            defaultValue={post.apply_url ?? ""}
            placeholder="Registration URL (https://...)"
            style={fieldStyle}
          />
          <input
            name="location"
            maxLength={120}
            defaultValue={post.location ?? ""}
            placeholder="Location (e.g., AB5 204)"
            style={fieldStyle}
          />
          <input
            name="deadline"
            type="date"
            min={istDate()}
            defaultValue={post.deadline ? istDate(new Date(post.deadline)) : ""}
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
              padding: 10,
              fontSize: 13,
            }}
          >
            {state.error}
          </p>
        )}

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <select
            name="status"
            aria-label="Posting status"
            defaultValue={post.status === "closed" ? "draft" : post.status}
            style={fieldStyle}
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          <button type="submit" disabled={pending || uploading} className="btn-primary">
            {pending ? "Saving..." : "Save Changes →"}
          </button>

          <button
            type="button"
            onClick={handleCancel}
            disabled={pending || uploading}
            className="btn-secondary"
          >
            Cancel
          </button>
        </div>
      </fieldset>
    </form>
  );
}
