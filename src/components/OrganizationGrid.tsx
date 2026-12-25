import Link from "next/link";
import { groupOf } from "@/lib/filters";
import type { OrganizationCard } from "@/types/organization";
import styles from "./OrganizationGrid.module.css";

export default function OrganizationGrid({ organizations }: { organizations: OrganizationCard[] }) {
  return (
    <div className={styles.grid}>
      {organizations.map((org) => (
        <article key={org.slug} className={styles.card}>
          <div className={styles.meta}>
            <span>{groupOf(org)}</span>
            {org.is_sample && <span>Sample</span>}
          </div>
          <h3>
            <Link href={`/organizations/${org.slug}`} prefetch={false}>
              {org.name}
            </Link>
          </h3>
          <p>{org.description}</p>
          <span className={styles.action} aria-hidden="true">
            View profile →
          </span>
        </article>
      ))}
    </div>
  );
}
