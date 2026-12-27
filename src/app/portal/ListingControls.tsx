"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { POSTING_TYPES, BRANCH_TAGS, INTEREST_TAGS, labels, type ListingFilters } from "@/lib/posting-tags";
import styles from "./portal.module.css";

type Props = {
  filters: ListingFilters;
  organizations: [string, string][];
  groups: string[];
  tags: boolean;
};

export default function ListingControls({ filters, organizations, groups, tags }: Props) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const count = [filters.org, filters.type, filters.group, filters.interest, filters.branch].filter(Boolean).length;

  return (
    <form action="/portal" method="get" className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        for (const [key, raw] of new FormData(event.currentTarget)) {
          if (typeof raw === "string" && raw.trim()) params.set(key, raw.trim());
        }
        setOpen(false);
        router.push(params.size ? `/portal?${params}` : "/portal");
      }}>
      <label className={styles.search}>
        Search posts
        <input type="search" name="q" maxLength={140} defaultValue={filters.q}
          placeholder="Post title or organization" />
      </label>
      <label className={styles.sort}>
        Sort by
        <select name="sort" defaultValue={filters.sort}>
          <option value="">Newest first</option>
          <option value="deadline">Deadline soonest</option>
        </select>
      </label>
      <button type="button" className={`btn-secondary ${styles.toggle}`} aria-expanded={open}
        aria-controls="post-filters" onClick={() => setOpen(!open)}>
        Filters{count ? ` (${count})` : ""} {open ? "−" : "+"}
      </button>
      <div id="post-filters" className={styles.advanced} data-open={open}>
        <label>Organization
          <select name="org" defaultValue={filters.org}>
            <option value="">All organizations</option>
            {organizations.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </label>
        <label>Posting type
          <select name="type" defaultValue={filters.type}>
            <option value="">All types</option>
            {POSTING_TYPES.map((type) => <option key={type} value={type}>{labels[type]}</option>)}
          </select>
        </label>
        <label>Category
          <select name="group" defaultValue={filters.group}>
            <option value="">All categories</option>
            {groups.map((group) => <option key={group}>{group}</option>)}
          </select>
        </label>
        {tags && <>
          <label>Branch
            <select name="branch" defaultValue={filters.branch}>
              <option value="">Any branch</option>
              {BRANCH_TAGS.map((branch) => <option key={branch}>{branch}</option>)}
            </select>
          </label>
          <label>Interest
            <select name="interest" defaultValue={filters.interest}>
              <option value="">All interests</option>
              {INTEREST_TAGS.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </>}
      </div>
      <div className={styles.actions}>
        <button className="btn-primary" type="submit">Apply filters</button>
        <button type="button" className="btn-secondary" onClick={(event) => {
          const form = event.currentTarget.form;
          if (form) {
            form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select").forEach((field) => { field.value = ""; });
          }
          setOpen(false);
          router.push("/portal");
        }}>Reset</button>
      </div>
    </form>
  );
}
