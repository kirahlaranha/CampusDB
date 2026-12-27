export const POSTING_TYPES = ["recruitment", "workshop", "event", "announcement"] as const;
export type NewPostingType = (typeof POSTING_TYPES)[number];

export const labels: Record<NewPostingType, string> = {
  recruitment: "Recruitment",
  event: "Event",
  workshop: "Workshop",
  announcement: "Announcement",
};

// Earlier project-team posts used a separate type. Preserve the stored values.
export function displayType(type: string) {
  return type === "project_opening" ? "recruitment" : type;
}

export const BRANCH_TAGS = [
  "All Branches", "CSE", "IT", "CCE", "AI/ML", "Data Science", "Mathematics & Computing",
  "ECE", "EEE", "E&I", "Electronics & Computer", "Biomedical", "Mechanical",
  "Mechatronics", "Automobile", "Aeronautical", "Industrial & Production",
  "Civil", "Chemical", "Biotechnology", "Other",
] as const;

export const INTEREST_TAGS = [
  "Software Development", "Coding", "Web Development", "AI/ML", "Cybersecurity", "Data Science",
  "Robotics", "CAD/CAE", "Automotive", "Aerospace", "Manufacturing", "Fluid Mechanics",
  "FEA", "CFD", "Thermal Engineering", "Mechatronics", "Embedded Systems", "IoT",
  "Circuits", "VLSI", "Control Systems", "Research", "Product Design", "Finance",
  "Entrepreneurship", "Marketing", "Management", "Design", "Media", "Cultural", "Sports",
] as const;

export function missingTags(error: { code: string; message: string } | null) {
  return !!error && ["42703", "PGRST204"].includes(error.code) &&
    /branch_tags|interest_tags/.test(error.message);
}

export type ListingFilters = {
  q: string;
  org: string;
  type: string;
  branch: string;
  group: string;
  interest: string;
  sort: string;
};

export function parseListingFilters(
  params: Record<string, string | string[] | undefined>,
  groups: readonly string[],
): ListingFilters {
  function read(key: string, options?: readonly string[]) {
    const raw = params[key];
    if (typeof raw !== "string") return "";
    const value = raw.trim().slice(0, 140);
    return !options || options.includes(value) ? value : "";
  }
  return {
    q: read("q"), org: read("org"), type: read("type", POSTING_TYPES),
    branch: read("branch", BRANCH_TAGS), interest: read("interest", INTEREST_TAGS),
    group: read("group", groups), sort: read("sort", ["deadline"]),
  };
}

type Filterable = {
  title: string;
  posting_type: string;
  branch_tags?: string[];
  interest_tags?: string[];
  deadline: string | null;
  organization: { name: string; mark: string | null; slug: string; group: string };
};

// The incoming feed is newest-first. Stable sorting keeps that order for tied deadlines.
export function filterListings<T extends Filterable>(rows: T[], filters: ListingFilters): T[] {
  const { q, org, group, type, interest, branch, sort } = filters;
  const search = q.toLowerCase().replace(/\s+/g, " ");
  const matches = rows.filter((row) => {
    const club = row.organization;
    if (org && club.slug !== org) return false;
    if (group && group !== club.group) return false;
    if (type && displayType(row.posting_type) !== type) return false;
    if (interest && !row.interest_tags?.includes(interest)) return false;
    if (branch && !row.branch_tags?.includes("All Branches") && !row.branch_tags?.includes(branch)) return false;
    return !search || [row.title, club.name, club.mark].some(
      (field) => field?.toLowerCase().replace(/\s+/g, " ").includes(search),
    );
  });
  if (sort === "deadline") {
    matches.sort((a, b) => {
      if (!a.deadline) return b.deadline ? 1 : 0;
      if (!b.deadline) return -1;
      return Date.parse(a.deadline) - Date.parse(b.deadline);
    });
  }
  return matches;
}

export function postingPageHref(path: string, page: number, filters: Record<string, string> = {}) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value) params.set(name, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `${path}${query ? "?" + query : ""}#postings`;
}
