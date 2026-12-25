-- 1. Student portal
CREATE INDEX IF NOT EXISTS idx_portal_postings_published_newest
ON public.portal_postings (
  created_at DESC,
  id DESC
)
WHERE status = 'published';

-- 2. Club head dashboard
CREATE INDEX IF NOT EXISTS idx_portal_postings_org_newest
ON public.portal_postings (
  organization_id,
  created_at DESC,
  id DESC
);

-- 3. Super admin dashboard
CREATE INDEX IF NOT EXISTS idx_portal_postings_newest
ON public.portal_postings (
  created_at DESC,
  id DESC
);
