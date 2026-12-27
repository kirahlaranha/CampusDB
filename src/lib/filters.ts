import type { DirectoryEntry, OrganizationCard } from "@/types/organization";

export const groups = ["Technical Clubs", "Non-Technical Clubs", "Major Student Projects"];

export const emptyFilters = { query: "", group: "", category: "", interest: "" };
export type Filters = typeof emptyFilters;

// Older seed records only have classification_display.
export function groupOf(org: Pick<OrganizationCard, "directory_group" | "classification_display">): string {
  if (org.directory_group?.trim()) return org.directory_group.trim();

  const label = org.classification_display ?? "";
  if (/non[- ]technical|cultural|sports/i.test(label)) return "Non-Technical Clubs";
  if (/project/i.test(label)) return "Major Student Projects";
  if (/technical|chapter/i.test(label)) return "Technical Clubs";
  return "Other";
}

export function categoryOf(org: DirectoryEntry): string {
  return org.directory_subcategory?.trim() || org.classification_display?.trim() || "";
}

export function uniqueLabels(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

// Use exactly the same interests for the dropdown, search and profile.
export function interestsOf(org: DirectoryEntry): string[] {
  return uniqueLabels([...(org.activity_domains ?? []), ...(org.focus_areas ?? [])]);
}

export function filterOrganizations(items: DirectoryEntry[], filters: Filters): DirectoryEntry[] {
  const query = filters.query.trim().toLowerCase();

  return items.filter((org) => {
    const group = groupOf(org);
    const category = categoryOf(org);
    const interests = interestsOf(org);

    if (filters.group && group !== filters.group) return false;
    if (filters.category && category !== filters.category) return false;
    if (filters.interest && !interests.includes(filters.interest)) return false;

    const fields = [
      org.name,
      org.mark,
      org.tag,
      org.description,
      group,
      category,
      org.classification_display,
      ...interests,
    ];
    return fields.join(" ").toLowerCase().includes(query);
  });
}
