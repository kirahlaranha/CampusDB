ALTER POLICY "Public read published portal postings"
ON public.portal_postings
USING (
  (
    status = 'published'
    AND EXISTS (
      SELECT 1
      FROM public.organizations AS org
      WHERE org.id = portal_postings.organization_id
        AND org.publication_ready IS TRUE
    )
  )
  OR public.is_club_head_of(organization_id)
  OR public.is_super_admin()
);
