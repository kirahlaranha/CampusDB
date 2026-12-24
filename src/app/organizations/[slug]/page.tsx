import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { categoryOf, groupOf, interestsOf } from "@/lib/filters";
import { getOrganizationBySlug } from "@/lib/organizations";
import ProfileDetails from "./ProfileDetails";
import styles from "./profile.module.css";

type Props = { params: Promise<{ slug: string }> };

export default function OrganizationPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <p className="container page" role="status">
          Loading profile…
        </p>
      }
    >
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: Props) {
  const { slug } = await params;
  const org = await getOrganizationBySlug(slug);
  if (!org) notFound();

  const interests = interestsOf(org);
  const group = groupOf(org);
  const category = categoryOf(org);

  return (
    <article className="container page">
      <Link href="/organizations">← Back to directory</Link>
      <header className={styles.header}>
        <p className="eyebrow">
          {group}
          {category && category !== group && ` · ${category}`}
        </p>
        <h1>{org.name}</h1>
        <p className="lead">{org.description}</p>
      </header>

      <div className={styles.columns}>
        <div className={styles.sections}>
          {org.about && org.about !== org.description && (
            <section>
              <h2>About</h2>
              <p>{org.about}</p>
            </section>
          )}
          {interests.length > 0 && (
            <section>
              <h2>Interests</h2>
              <ul className={styles.interests}>
                {interests.map((interest) => (
                  <li key={interest}>{interest}</li>
                ))}
              </ul>
            </section>
          )}
          {!!org.verified_facts?.length && (
            <section>
              <h2>Highlights</h2>
              <ul className={styles.facts}>
                {org.verified_facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <ProfileDetails organization={org} />
      </div>
    </article>
  );
}
