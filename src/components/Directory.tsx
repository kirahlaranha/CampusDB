"use client";

import { useState } from "react";
import {
  categoryOf,
  emptyFilters,
  filterOrganizations,
  groups,
  interestsOf,
  uniqueLabels,
  type Filters,
} from "@/lib/filters";
import type { DirectoryEntry } from "@/types/organization";
import OrganizationGrid from "./OrganizationGrid";
import styles from "./Directory.module.css";

export default function Directory({ organizations }: { organizations: DirectoryEntry[] }) {
  const [filters, setFilters] = useState(emptyFilters);
  const categories = uniqueLabels(organizations.map(categoryOf)).sort();
  const interests = uniqueLabels(organizations.flatMap(interestsOf)).sort();
  const results = filterOrganizations(organizations, filters);
  const hasFilters = Object.values(filters).some(Boolean);

  function change(field: keyof Filters, value: string) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className={styles.directory}>
      <div className={styles.controls}>
        <label>
          Search organizations
          <input
            type="search"
            placeholder="Name, acronym or interest"
            value={filters.query}
            onChange={(event) => change("query", event.target.value)}
          />
        </label>
        <label>
          Category
          <select
            value={filters.category}
            onChange={(event) => change("category", event.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label>
          Interest
          <select
            value={filters.interest}
            onChange={(event) => change("interest", event.target.value)}
          >
            <option value="">All interests</option>
            {interests.map((interest) => (
              <option key={interest}>{interest}</option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.groups} role="group" aria-label="Organization type">
        {["", ...groups].map((group) => (
          <button
            key={group}
            aria-pressed={filters.group === group}
            onClick={() => change("group", group)}
          >
            {group || "All organizations"}
          </button>
        ))}
      </div>

      <div className={styles.summary}>
        <span role="status">
          Showing {results.length} of {organizations.length} organizations
        </span>
        {hasFilters && <button onClick={() => setFilters(emptyFilters)}>Reset filters</button>}
      </div>

      {results.length > 0 ? (
        <OrganizationGrid organizations={results} />
      ) : (
        <div className={styles.empty}>
          <h2>No matching organizations</h2>
          <p>Try another keyword or reset the filters.</p>
        </div>
      )}
    </div>
  );
}
