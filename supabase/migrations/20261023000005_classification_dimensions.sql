-- CampusDB Milestone 1B.2D - Add missing classification dimensions
-- Additive migration adding directory_subcategory, primary_type, and secondary_types to public.organizations
-- Authorized by ADMIN for 1B.2D controlled staging import

ALTER TABLE public.organizations
ADD COLUMN IF NOT EXISTS directory_subcategory TEXT,
ADD COLUMN IF NOT EXISTS primary_type TEXT,
ADD COLUMN IF NOT EXISTS secondary_types TEXT[];

-- Create performance indexes for classification filtering
CREATE INDEX IF NOT EXISTS idx_organizations_directory_subcategory ON public.organizations(directory_subcategory);
CREATE INDEX IF NOT EXISTS idx_organizations_primary_type ON public.organizations(primary_type);
