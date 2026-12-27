"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient, getCurrentUserContext } from "@/lib/supabase/server";
import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy";

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();

  await supabase.auth.signOut();

  redirect("/");
}

type PasswordState = {
  error?: string;
  success?: boolean;
};

export async function changePassword(
  _previous: PasswordState,
  form: FormData,
): Promise<PasswordState> {
  const current = form.get("currentPassword");
  const password = form.get("newPassword");
  const confirm = form.get("confirmPassword");

  if (
    typeof current !== "string" || !current ||
    typeof password !== "string" || !password ||
    typeof confirm !== "string" || !confirm
  ) {
    return {
      error: "Fill in all three password fields.",
    };
  }

  if (password !== confirm) {
    return {
      error: "The new passwords do not match.",
    };
  }

  if (current === password) {
    return {
      error: "Choose a different new password.",
    };
  }

  if (Array.from(password).length < MIN_PASSWORD_LENGTH) {
    return {
      error: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
  }

  const signIn =
    "Please sign out and sign back in, then try again.";

  const failed =
    "Could not confirm the password change. Please try again.";

  try {
    const ctx = await getCurrentUserContext();

    if (
      !ctx ||
      !["club_head", "super_admin"].includes(ctx.systemRole)
    ) {
      return { error: signIn };
    }

    const supabase = await createSupabaseServerClient();

    const { error } = await supabase.auth.updateUser({
      current_password: current,
      password,
    });

    if (!error) {
      return { success: true };
    }

    const messages: Record<string, string> = {
      current_password_mismatch:
        "Your current password is incorrect.",

      current_password_required:
        "Enter your current password.",

      same_password:
        "Choose a different new password.",

      weak_password:
        "Try a longer password with mixed case, numbers and symbols.",

      reauthentication_needed: signIn,

      session_not_found: signIn,

      over_request_rate_limit:
        "Too many attempts. Please wait and try again.",
    };

    return {
      error: messages[error.code ?? ""] ?? failed,
    };
  } catch {
    return { error: failed };
  }
}
