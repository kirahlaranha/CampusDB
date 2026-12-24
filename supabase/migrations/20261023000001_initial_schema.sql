-- Supabase Migration for CampusDB Milestone 1B
-- Organizations, Classifications, and Organization-Classification relationships

-- Organizations table
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  mark TEXT,
  tag TEXT,
  classification_display TEXT,
  description TEXT NOT NULL,
  about TEXT,
  source_info TEXT,
  website TEXT,
  contact TEXT,
  verified_facts TEXT[],
  focus_areas TEXT[],
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_sample BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_date TIMESTAMPTZ DEFAULT NOW()
);

-- Classifications table
CREATE TABLE IF NOT EXISTS public.classifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key_name TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  description TEXT
);

-- Many-to-many relationship table
CREATE TABLE IF NOT EXISTS public.organization_classifications (
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  classification_id UUID NOT NULL REFERENCES public.classifications(id) ON DELETE CASCADE,
  PRIMARY KEY (organization_id, classification_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_organizations_slug ON public.organizations(slug);
CREATE INDEX IF NOT EXISTS idx_organizations_name ON public.organizations(name);
CREATE INDEX IF NOT EXISTS idx_classifications_key ON public.classifications(key_name);

-- Enable Row Level Security
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_classifications ENABLE ROW LEVEL SECURITY;

-- Public read policies
CREATE POLICY "Public read organizations"
  ON public.organizations FOR SELECT
  USING (true);

CREATE POLICY "Public read classifications"
  ON public.classifications FOR SELECT
  USING (true);

CREATE POLICY "Public read organization classifications"
  ON public.organization_classifications FOR SELECT
  USING (true);

-- Deny anonymous inserts/updates/deletes
CREATE POLICY "Deny anonymous insert organizations"
  ON public.organizations FOR INSERT
  WITH CHECK (false);

CREATE POLICY "Deny anonymous update organizations"
  ON public.organizations FOR UPDATE
  USING (false);

CREATE POLICY "Deny anonymous delete organizations"
  ON public.organizations FOR DELETE
  USING (false);

-- Deny anonymous inserts/updates/deletes on classifications
CREATE POLICY "Deny anonymous insert classifications"
  ON public.classifications FOR INSERT
  WITH CHECK (false);

CREATE POLICY "Deny anonymous update classifications"
  ON public.classifications FOR UPDATE
  USING (false);

CREATE POLICY "Deny anonymous delete classifications"
  ON public.classifications FOR DELETE
  USING (false);

-- Deny anonymous inserts/updates/deletes on organization_classifications
CREATE POLICY "Deny anonymous insert organization_classifications"
  ON public.organization_classifications FOR INSERT
  WITH CHECK (false);

CREATE POLICY "Deny anonymous update organization_classifications"
  ON public.organization_classifications FOR UPDATE
  USING (false);

CREATE POLICY "Deny anonymous delete organization_classifications"
  ON public.organization_classifications FOR DELETE
  USING (false);
