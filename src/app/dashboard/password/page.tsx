"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/actions/auth";
import PasswordField from "@/components/PasswordField";
import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy";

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
          Use at least {MIN_PASSWORD_LENGTH} characters for your new password.
        </p>
      </div>

      <form
        action={action}
        style={{ display: "grid", gap: 16 }}
      >
        {fields.map(([name, label]) => (
          <PasswordField
            key={name}
            label={label}
            name={name}
            required
            disabled={pending}
            minLength={name === "currentPassword" ? 1 : MIN_PASSWORD_LENGTH}
            autoComplete={
              name === "currentPassword"
                ? "current-password"
                : "new-password"
            }
          />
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
