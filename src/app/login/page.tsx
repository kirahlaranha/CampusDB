"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const requestedPath = searchParams.get("next");
  const nextPath =
    ((requestedPath === "/admin") || (requestedPath === "/dashboard/password")) ? requestedPath : "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) throw signInError;
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid login credentials.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 420, paddingBlock: "64px 96px" }}>
      <p style={{ color: "var(--accent)", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
        CAMPUSDB MANAGEMENT
      </p>
      <h1 style={{ fontSize: 28, fontWeight: 900, marginBottom: 8 }}>Club Head & Admin Sign In</h1>
      <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 24 }}>
        Authorized club leads and CampusDB administrators sign in below.
      </p>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 700 }}>
          Email Address
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{ padding: "10px 12px", border: "1px solid var(--control)", fontSize: 14 }}
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 700 }}>
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            style={{ padding: "10px 12px", border: "1px solid var(--control)", fontSize: 14 }}
          />
        </label>

        {error && (
          <p style={{ color: "var(--danger)", background: "var(--danger-bg)", border: "1px solid var(--danger-line)", padding: 10, fontSize: 13 }}>
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="btn-primary" style={{ justifyContent: "center" }}>
          {loading ? "Signing in..." : "Sign In →"}
        </button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="container" style={{ paddingBlock: 64 }}>Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}

