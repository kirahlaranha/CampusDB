// Match the names returned by Supabase. The demo uses the same fields.
export interface Organization {
  id: string;
  slug: string;
  name: string;
  mark: string | null;
  tag: string | null;
  description: string;
  about: string | null;
  directory_group?: string | null;
  directory_subcategory?: string | null;
  classification_display: string | null;
  focus_areas: string[] | null;
  activity_domains?: string[] | null;
  website: string | null;
  contact: string | null;
  updated_date: string | null;
  source_info: string | null;
  verified_facts: string[] | null;
  evidence_category?: string | null;
  is_sample: boolean | null;
  publication_ready: boolean | null;
}

export type OrganizationCard = Pick<
  Organization,
  | "id"
  | "slug"
  | "name"
  | "description"
  | "directory_group"
  | "classification_display"
  | "is_sample"
>;

export type DirectoryEntry = OrganizationCard &
  Pick<
    Organization,
    | "mark"
    | "tag"
    | "directory_subcategory"
    | "focus_areas"
    | "activity_domains"
  >;

export type PostingType = "recruitment" | "event" | "workshop" | "project_opening" | "announcement";
export type PostingStatus = "draft" | "published" | "closed";

export interface PortalPosting {
  id: string;
  organization_id: string;
  created_by: string;
  title: string;
  posting_type: PostingType;
  branch_tags?: string[];
  interest_tags?: string[];
  summary: string;
  body: string | null;
  banner_url: string | null;
  apply_url: string | null;
  location: string | null;
  event_date: string | null;
  deadline: string | null;
  status: PostingStatus;
  created_at: string;
  updated_at: string;
  organization?: Pick<Organization, "id" | "slug" | "name" | "mark" | "directory_group">;
}
