import Link from "next/link";
import { getCurrentUserContext } from "@/lib/supabase/server";
import { signOutAction } from "@/app/actions/auth";

export default async function Navigation() {
  const ctx = await getCurrentUserContext();

  return (
    <nav
      aria-label="Main"
      style={{
        alignItems: "center",
        flexWrap: "wrap",
        gap: "4px 20px",
      }}
    >
      <Link
        href="/organizations"
        style={{ color: "#495057", textDecoration: "none" }}
      >
        Directory
      </Link>

      <Link
        href="/portal"
        style={{ color: "#495057", textDecoration: "none" }}
      >
        Student Portal
      </Link>

      {ctx ? (
        <>
          <Link
            href="/dashboard"
            style={{ color: "#E8590C", textDecoration: "none" }}
          >
            Club Handle
          </Link>

          {ctx.systemRole === "super_admin" && (
            <Link
              href="/admin"
              style={{ color: "#212529", textDecoration: "none" }}
            >
              Admin
            </Link>
          )}

          <Link href="/dashboard/password">
            Change Password
          </Link>

          <form action={signOutAction}>
            <button
              type="submit"
              style={{
                border: "1px solid #DEE2E6",
                background: "#F8F9FA",
                padding: "6px 12px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Sign Out
            </button>
          </form>
        </>
      ) : (
        <Link
          href="/login"
          style={{ color: "#E8590C", textDecoration: "none" }}
        >
          Login→
        </Link>
      )}
    </nav>
  );
}
