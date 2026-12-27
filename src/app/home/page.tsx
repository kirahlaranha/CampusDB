import Image from "next/image";
import Link from "next/link";
import OrganizationGrid from "@/components/OrganizationGrid";
import { getFeaturedOrganizations } from "@/lib/organizations";
import styles from "../home.module.css";

export default async function HomePage() {
  const { featured, total } = await getFeaturedOrganizations();

  return (
    <>
      <section className={`container ${styles.hero}`}>
        <div>
          <p className="eyebrow">MIT Manipal</p>
          <h1>Find your club or project team</h1>
          <p className="lead">
            Explore student chapters, cultural clubs and engineering teams across campus.
          </p>
          <Link className="button" href="/organizations">
            Explore organizations →
          </Link>
        </div>
        <figure>
          <Image
            src="/assets/mit-manipal-campus.jpg"
            alt="Aerial view of the MIT Manipal campus"
            width={1280}
            height={959}
            sizes="(max-width: 760px) 90vw, 560px"
            preload
          />
          <figcaption>
            MIT Manipal campus ·{" "}
            <a href="https://commons.wikimedia.org/wiki/File:MIT_Manipal_Campus.jpg">
              Wikimedia Commons, CC BY-SA 4.0
            </a>
          </figcaption>
        </figure>
      </section>
      {featured.length > 0 && (
        <section className={styles.featured}>
          <div className="container">
            <div className={styles.heading}>
              <h2>Featured organizations</h2>
              <Link href="/organizations">
                View all{total === null ? "" : ` ${total}`} &rarr;
              </Link>
            </div>
            <OrganizationGrid organizations={featured} />
          </div>
        </section>
      )}
    </>
  );
}
