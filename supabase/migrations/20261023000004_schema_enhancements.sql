-- CampusDB Milestone 1B.2C - Schema Enhancements Migration
-- This migration adds research tracking columns and new tables
-- Designed to work with publication_ready column from previous migration

-- ============================================================================
-- PART 1: Add research tracking columns to organizations
-- ============================================================================

ALTER TABLE public.organizations
ADD COLUMN IF NOT EXISTS research_id TEXT,
ADD COLUMN IF NOT EXISTS evidence_category TEXT,
ADD COLUMN IF NOT EXISTS activity_domains TEXT[],
ADD COLUMN IF NOT EXISTS directory_group TEXT,
ADD COLUMN IF NOT EXISTS created_from_research BOOLEAN DEFAULT FALSE;

-- ============================================================================
-- PART 2: Create sources table for research provenance
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.sources (
  id TEXT PRIMARY KEY,
  source_title TEXT,
  source_type TEXT,
  publisher TEXT,
  source_url TEXT,
  publication_date DATE,
  retrieval_date DATE,
  evidence_category TEXT
);

-- ============================================================================
-- PART 3: Create organization_sources junction table
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.organization_sources (
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES public.sources(id) ON DELETE CASCADE,
  claim_type TEXT,
  PRIMARY KEY (organization_id, source_id)
);

-- ============================================================================
-- PART 4: Create indexes for performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_organizations_research_id ON public.organizations(research_id);
CREATE INDEX IF NOT EXISTS idx_organizations_directory_group ON public.organizations(directory_group);
CREATE INDEX IF NOT EXISTS idx_organizations_created_from_research ON public.organizations(created_from_research);

-- ============================================================================
-- PART 5: Add CHECK constraints for data integrity
-- ============================================================================

-- Directory group constraint
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'organizations_directory_group_check') THEN
    ALTER TABLE public.organizations
    ADD CONSTRAINT organizations_directory_group_check CHECK (
      directory_group IS NULL OR
      directory_group IN ('Technical Clubs', 'Non-Technical Clubs', 'Major Student Projects', 'Institutional Units', 'Classification Pending')
    );
  END IF;
END $$;

-- Evidence category constraint (matches research dataset values)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'organizations_evidence_category_check') THEN
    ALTER TABLE public.organizations
    ADD CONSTRAINT organizations_evidence_category_check CHECK (
      evidence_category IS NULL OR
      evidence_category IN ('A — Recent official MIT/MAHE', 'B — Historical official MIT/MAHE',
                             'C — Secondary', 'D — Secondary corroboration', 'E — Weak or conflicting evidence')
    );
  END IF;
END $$;

-- ============================================================================
-- PART 6: Enable RLS on new tables (protect internal research data)
-- ============================================================================

ALTER TABLE public.sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Deny public read sources" ON public.sources;
CREATE POLICY "Deny public read sources"
  ON public.sources FOR SELECT
  USING (false);

ALTER TABLE public.organization_sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Deny public read organization_sources" ON public.organization_sources;
CREATE POLICY "Deny public read organization_sources"
  ON public.organization_sources FOR SELECT
  USING (false);

-- ============================================================================
-- PART 7: Update existing records
-- ============================================================================

-- ============================================================================
-- PART 8: RLS Policy Correction - Atomic transition to publication-ready filtering
-- ============================================================================

-- CRITICAL: Drop the old unrestricted policy first to prevent OR combination issue
DROP POLICY IF EXISTS "Public read organizations" ON public.organizations;

-- Create corrected policy that only allows reading published organizations
CREATE POLICY "Public read published organizations"
  ON public.organizations
  FOR SELECT
  USING (publication_ready = true);

-- ============================================================================
-- PART 9: Update existing records
-- ============================================================================

-- Mark existing 11 organizations as original CampusDB records (not from research import)
UPDATE public.organizations SET created_from_research = false WHERE created_from_research IS NULL;