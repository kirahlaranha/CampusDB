"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/actions/auth";

const fields = [
  ["currentPassword", "Current password"],
  ["newPassword", "New password"],
  ["confirmPassword", "Confirm new password"],
] as const;

export default function PasswordPage() {
  const [state, action, pending] = useActionState(
    changePassword,
    {},
  );

  return (
    <section
      className="container page"
      style={{ maxWidth: 440 }}
    >
      <div>
        <p className="eyebrow">Account settings</p>

        <h1 style={{ fontSize: 30, marginBlock: 8 }}>
          Change password
        </h1>

        <p>
          Use at least 8 characters for your new password.
        </p>
      </div>

      <form
        action={action}
        style={{ display: "grid", gap: 16 }}
      >
        {fields.map(([name, label]) => (
          <label
            key={name}
            style={{
              display: "grid",
              gap: 6,
              fontWeight: 600,
            }}
          >
            {label}

            <input
              type="password"
              name={name}
              required
              disabled={pending}
              minLength={name === "currentPassword" ? 1 : 8}
              autoComplete={
                name === "currentPassword"
                  ? "current-password"
                  : "new-password"
              }
              style={{
                padding: 10,
                border: "1px solid var(--control)",
                borderRadius: 8,
                minWidth: 0,
              }}
            />
          </label>
        ))}

        {!pending && state.error && (
          <p role="alert" style={{ color: "var(--danger)" }}>
            {state.error}
          </p>
        )}

        {!pending && state.success && (
          <p role="status" style={{ color: "var(--success)" }}>
            Password changed. Use your new password next
            time you sign in.
          </p>
        )}

        <button
          type="submit"
          className="button"
          disabled={pending}
        >
          {pending ? "Saving…" : "Save new password"}
        </button>
      </form>
    </section>
  );
}
