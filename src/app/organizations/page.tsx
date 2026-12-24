import Directory from "@/components/Directory";
import { getOrganizations } from "@/lib/organizations";

export default async function OrganizationsPage() {
  const organizations = await getOrganizations();

  return (
    <section className="container page">
      <h1>Explore organizations</h1>
      {organizations.length === 0 ? (
        <p>No organizations have been published yet.</p>
      ) : (
        <Directory organizations={organizations} />
      )}
    </section>
  );
}
