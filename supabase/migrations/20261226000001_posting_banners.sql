ALTER TABLE public.portal_postings
ADD COLUMN IF NOT EXISTS banner_url TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'posting-banners',
  'posting-banners',
  true,
  524288, -- 512 KB max
  ARRAY['image/webp'] -- ONLY compressed WebP files allowed in storage
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Public read posting banners"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'posting-banners');

CREATE POLICY "Club heads upload banners to their own org folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'posting-banners'
    AND (
      public.is_club_head_of((storage.foldername(name))[1]::uuid)
      OR public.is_super_admin()
    )
  );

CREATE POLICY "Club heads delete banners in their own org folder"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'posting-banners'
    AND (
      public.is_club_head_of((storage.foldername(name))[1]::uuid)
      OR public.is_super_admin()
    )
  );
