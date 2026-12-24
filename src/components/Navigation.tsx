import Link from "next/link";
import { getCurrentUserContext } from "@/lib/supabase/server";
import { signOutAction } from "@/app/actions/auth";

export default async function Navigation() {
  const ctx= await getCurrentUserContext();

  return (
    <header style={{ borderBottom: "1px solid #DEE2E6", background: "#FFFFFF" }}>
      <div
        className="container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 64,
          gap: 16,
        }}
      >

        <nav aria-label="Main">
          <Link href="/organizations" style={{ color: "#495057", textDecoration: "none" }}>
            Directory
          </Link>
          <Link href="/portal" style={{ color: "#495057", textDecoration: "none" }}>
            Active Listings
          </Link>

          {ctx ? (<>
              <Link href="/dashboard" style={{ color: "#E8590C", textDecoration: "none" }}>
                Club Handle
              </Link>
              {ctx.systemRole === "super_admin" && (
                <Link href="/admin" style={{ color: "#212529", textDecoration: "none" }}>
                  Admin Panel
                </Link>
              )}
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
            <Link href="/login" style={{ color: "#E8590C", textDecoration: "none" }}>
              Club Login &rarr;
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
