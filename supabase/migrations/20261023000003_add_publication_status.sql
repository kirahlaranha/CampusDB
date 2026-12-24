-- CampusDB Milestone 1B.2C - Add publication_ready column
-- Adds publication_ready column with default FALSE
-- RLS policy transition handled in separate migration 20261023000004

ALTER TABLE public.organizations
ADD COLUMN IF NOT EXISTS publication_ready BOOLEAN DEFAULT FALSE;