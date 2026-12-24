import type { Organization } from "@/types/organization";
import styles from "./profile.module.css";

function displayDate(value: string | null) {
  if (!value || Number.isNaN(Date.parse(value))) return "Unknown";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export default function ProfileDetails({ organization: org }: { organization: Organization }) {
  return (
    <aside className={styles.details}>
      <h2>Quick info</h2>
      {org.is_sample && <p>Sample profile · Check details with the organization.</p>}
      {org.contact && <a href={`mailto:${org.contact}`}>{org.contact}</a>}
      {org.website && /^https?:\/\//i.test(org.website) && (
        <a href={org.website} target="_blank" rel="noreferrer">
          Visit website ↗
        </a>
      )}
      <p>Last updated · {displayDate(org.updated_date)}</p>
      {(org.source_info || org.evidence_category) && (
        <details>
          <summary>Sources</summary>
          {org.source_info && <p>{org.source_info}</p>}
          {org.evidence_category && <p>{org.evidence_category}</p>}
        </details>
      )}
    </aside>
  );
}
