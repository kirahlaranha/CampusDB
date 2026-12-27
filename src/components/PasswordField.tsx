"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "type" | "id"> & {
  label: string;
};

export default function PasswordField({ label, ...props }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(false);

  const action = visible ? "Hide" : "Show";

  useEffect(() => {
    const form = input.current?.form;
    const hide = () => setVisible(false);

    form?.addEventListener("submit", hide);

    return () => form?.removeEventListener("submit", hide);
  }, []);

  return (
    <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
      <label
        htmlFor={id}
        style={{ fontSize: 14, fontWeight: 600 }}
      >
        {label}
      </label>

      <div style={{ position: "relative" }}>
        <input
          {...props}
          ref={input}
          id={id}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          style={{
            width: "100%",
            minWidth: 0,
            padding: "10px 72px 10px 12px",
            border: "1px solid var(--control)",
            borderRadius: 8,
            fontSize: 14,
          }}
        />

        <button
          type="button"
          disabled={props.disabled}
          aria-controls={id}
          aria-label={`${action} ${label.toLowerCase()}`}
          onClick={() => setVisible(v => !v)}
          style={{
            position: "absolute",
            inset: "0 0 0 auto",
            width: 66,
            border: 0,
            background: "transparent",
            color: "var(--accent)",
            fontSize: 14,
            fontWeight: 700,
          }}
        >
          {action}
        </button>
      </div>
    </div>
  );
}
