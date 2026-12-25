"use client";
import { istDate } from "@/lib/deadlines";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  createPosting,
  type PostingFormState,
} from "@/app/actions/postings";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { compressImageToWebP } from "@/lib/image-compress";

const initial: PostingFormState = { error: null };

const fieldStyle = {
  padding: "10px 12px",
  border: "1px solid #CED4DA",
  background: "#FFFFFF",
  minWidth: 0,
};

const rowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
  gap: 12,
};

export default function CreatePostingForm({
                                            organizationId,
                                            initialId,
                                          }: {
  organizationId: string;
  initialId: string;
}) {
  const [state, action, pending] = useActionState(createPosting, initial);
  const [bannerUrl, setBannerUrl] = useState<string>("");
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const values = state.values;
  const activeId = state.nextId ?? values?.id ?? initialId;

  useEffect(() => {
    if (state.saved) {
      setBannerUrl("");
      setStoragePath(null);
      setUploadError(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [state.saved, state.nextId]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploading(true);

    try {
      const supabase = createSupabaseBrowserClient();

      if (storagePath) {
        await supabase.storage.from("posting-banners").remove([storagePath]);
      }

      const webpBlob = await compressImageToWebP(file);
      const path = `${organizationId}/${activeId}-${Date.now()}.webp`;

      const { error: uploadErr } = await supabase.storage
        .from("posting-banners")
        .upload(path, webpBlob, {
          contentType: "image/webp",
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadErr) throw uploadErr;

      const { data } = supabase.storage.from("posting-banners").getPublicUrl(path);
      setStoragePath(path);
      setBannerUrl(data.publicUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not upload banner image.",
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveBanner() {
    if (storagePath) {
      const supabase = createSupabaseBrowserClient();
      await supabase.storage.from("posting-banners").remove([storagePath]);
    }
    setBannerUrl("");
    setStoragePath(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <form action={action} style={{ maxWidth: 680 }}>
      <input type="hidden" name="id" value={activeId} />
      <input type="hidden" name="organization_id" value={organizationId} />
      <input type="hidden" name="banner_url" value={bannerUrl} />

      <fieldset
        disabled={pending || uploading}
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
            defaultValue={values?.posting_type ?? "recruitment"}
            style={fieldStyle}
          >
            <option value="recruitment">Recruitment</option>
            <option value="event">Event</option>
            <option value="workshop">Workshop</option>
            <option value="project_opening">Project Opening</option>
            <option value="announcement">Announcement</option>
          </select>
        </div>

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

        <div style={{ display: "grid", gap: 8 }}>
          <label style={{ display: "grid", gap: 6 }}>
            <span>
              Event / Recruitment Banner{" "}
              <span style={{ fontSize: 12, color: "#65717C" }}>
                (Optional • auto-converted to WebP ≤ 512 KB)
              </span>
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              style={{ ...fieldStyle, padding: "8px 10px" }}
            />
          </label>

          {uploading && (
            <p style={{ fontSize: 13, color: "#E8590C", fontWeight: 700 }}>
              Compressing & uploading banner...
            </p>
          )}

          {uploadError && (
            <p
              role="alert"
              style={{
                color: "#C92A2A",
                background: "#FFF5F5",
                border: "1px solid #FFC9C9",
                padding: 10,
                fontSize: 13,
              }}
            >
              {uploadError}
            </p>
          )}

          {bannerUrl && (
            <div
              style={{
                border: "1px solid #DEE2E6",
                background: "#FFFFFF",
                padding: 10,
                display: "grid",
                gap: 8,
              }}
            >
              <img
                src={bannerUrl}
                alt="Uploaded banner preview"
                style={{
                  width: "100%",
                  maxHeight: 220,
                  objectFit: "cover",
                  display: "block",
                }}
              />
              <button
                type="button"
                onClick={handleRemoveBanner}
                style={{
                  justifySelf: "start",
                  padding: "4px 10px",
                  border: "1px solid #FFA8A8",
                  background: "#FFF5F5",
                  color: "#C92A2A",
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
              color: "#C92A2A",
              background: "#FFF5F5",
              border: "1px solid #FFC9C9",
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
              color: "#2B8A3E",
              background: "#EBFBEE",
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
            disabled={pending || uploading}
            className="btn-primary"
          >
            {pending ? "Saving..." : uploading ? "Uploading Banner..." : "Create Posting →"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
