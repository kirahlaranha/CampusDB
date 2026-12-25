"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export default function BannerLightbox({ src, alt, }: {
  src: string;
  alt: string;
}) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setZoom(1);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function handleOpen() {
    setZoom(1);
    setOpen(true);
  }

  function handleClose() {
    setOpen(false);
    setZoom(1);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`View full image for ${alt}`}
        style={{
          display: "block",
          width: "100%",
          padding: 0,
          border: 0,
          borderBottom: "1px solid #DEE2E6",
          background: "#F8F9FA",
          cursor: "zoom-in",
          position: "relative",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy"
          style={{
            width: "100%",
            aspectRatio: "16 / 9",
            objectFit: "cover",
            display: "block",
          }}
        />
        <span
          style={{
            position: "absolute",
            right: 10,
            bottom: 10,
            background: "rgba(33, 37, 41, 0.82)",
            color: "#FFFFFF",
            fontSize: 11,
            fontWeight: 700,
            padding: "4px 8px",
            letterSpacing: 0.3,
          }}
        >
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={handleClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(15, 18, 22, 0.9)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Top Controls Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 20px",
              background: "rgba(24, 28, 34, 0.95)",
              borderBottom: "1px solid rgba(255,255,255,0.12)",
              color: "#FFFFFF",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                maxWidth: "50vw",
              }}
            >
              {alt}
            </span>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))}
                disabled={zoom <= 1}
                style={controlBtnStyle}
              >
                − Zoom Out
              </button>
              <span style={{ fontSize: 12, fontWeight: 700, minWidth: 44, textAlign: "center" }}>
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.5).toFixed(1)))}
                disabled={zoom >= 2.5}
                style={controlBtnStyle}
              >
                + Zoom In
              </button>
              {zoom > 1 && (
                <button type="button" onClick={() => setZoom(1)} style={controlBtnStyle}>
                  Reset
                </button>
              )}
              <a
                href={src}
                target="_blank"
                rel="noreferrer"
                style={{ ...controlBtnStyle, textDecoration: "none" }}
              >
                Open Tab ↗
              </a>
              <button
                type="button"
                onClick={handleClose}
                style={{
                  ...controlBtnStyle,
                  background: "#E8590C",
                  borderColor: "#E8590C",
                }}
              >
                ✕ Close
              </button>
            </div>
          </div>

          {/* Scrollable Zoom Canvas */}
          <div
            onClick={handleClose}
            style={{
              flex: 1,
              overflow: "auto",
              display: "flex",
              alignItems: zoom > 1 ? "flex-start" : "center",
              justifyContent: zoom > 1 ? "flex-start" : "center",
              padding: 24,
            }}
          >
            <img
              src={src}
              alt={alt}
              onClick={(e) => {
                e.stopPropagation();
                setZoom((z) => (z === 1 ? 1.75 : 1));
              }}
              style={{
                maxWidth: zoom === 1 ? "92vw" : "none",
                maxHeight: zoom === 1 ? "82vh" : "none",
                width: zoom > 1 ? `${zoom * 75}vw` : "auto",
                height: "auto",
                objectFit: "contain",
                boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
                cursor: zoom === 1 ? "zoom-in" : "zoom-out",
                transition: "width 0.15s ease",
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}

const controlBtnStyle: React.CSSProperties = {
  padding: "6px 10px",
  border: "1px solid rgba(255,255,255,0.25)",
  background: "rgba(255,255,255,0.08)",
  color: "#FFFFFF",
  fontSize: 12,
  fontWeight: 700,
  cursor: "pointer",
};
