import { redirect } from "next/navigation";
import { createSupabaseServerClient, getCurrentUserContext } from "@/lib/supabase/server";
import { assignClubHead, revokeClubHead, toggleOrganizationPublished } from "@/app/actions/admin";

export default async function SuperAdminPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx || ctx.systemRole !== "super_admin") {
    redirect("/portal");
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: organizations }, { data: memberships }] = await Promise.all([
    supabase.from("organizations").select("id, slug, name, mark, directory_group, publication_ready").order("name"),
    supabase
      .from("club_memberships")
      .select(`id, profile:profiles!club_memberships_user_id_fkey(email, full_name), organization:organizations(name)`)
      .order("created_at", { ascending: false }),
  ]);

  async function handleAssign(formData: FormData) {
    "use server";
    await assignClubHead({
      email: String(formData.get("email") || ""),
      organizationId: String(formData.get("organizationId") || ""),
    });
  }

  return (
    <div className="container" style={{ paddingBlock: "48px 96px" }}>
      <header style={{ marginBottom: 36, borderBottom: "1px solid var(--line)", paddingBottom: 24 }}>
        <p style={{ color: "var(--accent)", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
          SUPER ADMIN CONSOLE
        </p>
        <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>CampusDB Governance</h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>
          Assign or revoke Club Heads during board handovers and control organization publication visibility.
        </p>
      </header>

      <section style={{ background: "var(--surface)", border: "1px solid var(--line)", padding: 24, marginBottom: 40 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Assign Club Head Handle</h2>
        <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 16 }}>
          Create the Club Head user in <strong>Supabase Auth -&gt; Users</strong> first, then assign their email below.
        </p>
        <form action={handleAssign} style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <input
            type="email"
            name="email"
            required
            placeholder="president@learner.manipal.edu"
            style={{ padding: "10px 12px", border: "1px solid var(--control)", background: "var(--paper)", minWidth: 0, width: "min(100%, 300px)" }}
          />
          <select
            name="organizationId"
            required
            style={{ padding: "10px 12px", border: "1px solid var(--control)", background: "var(--paper)", minWidth: 0, width: "min(100%, 300px)" }}
          >
            <option value="">Select Organization...</option>
            {(organizations ?? []).map((org) => (
              <option key={org.id} value={org.id}>
                {org.name} ({org.mark || org.slug})
              </option>
            ))}
          </select>
          <button type="submit" className="btn-primary">
            Assign Handle →
          </button>
        </form>
      </section>

      <section style={{ marginBottom: 48 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 16 }}>
          Active Club Heads ({memberships?.length ?? 0})
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {(memberships ?? []).map((m) => {
            const prof = Array.isArray(m.profile) ? m.profile[0] : m.profile;
            const org = Array.isArray(m.organization) ? m.organization[0] : m.organization;
            return (
              <div
                key={m.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap", gap: 10,
                  alignItems: "center",
                  padding: 14,
                  border: "1px solid var(--line)",
                  background: "var(--paper)",
                }}
              >
                <div>
                  <strong>{org?.name}</strong> — {prof?.full_name} (<code>{prof?.email}</code>)
                </div>
                <form action={revokeClubHead.bind(null, m.id)}>
                  <button
                    type="submit"
                    style={{ padding: "6px 12px", border: "1px solid var(--danger-line)", background: "var(--danger-bg)", color: "var(--danger)", cursor: "pointer", fontWeight: 700, fontSize: 12 }}
                  >
                    Revoke Access
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 16 }}>
          Organizations Directory ({organizations?.length ?? 0})
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(organizations ?? []).map((org) => (
            <div
              key={org.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: 12,
                border: "1px solid var(--line)",
                background: "var(--paper)",
              }}
            >
              <div>
                <strong>{org.name}</strong>{" "}
                <span style={{ fontSize: 12, color: "var(--muted)" }}>({org.directory_group || "Unclassified"})</span>
              </div>
              <form action={toggleOrganizationPublished.bind(null, org.id, !org.publication_ready)}>
                <button type="submit" className="btn-secondary">
                  {org.publication_ready ? "Published ✓ (Unpublish)" : "Draft (Publish Now)"}
                </button>
              </form>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

