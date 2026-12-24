-- CampusDB Milestone 2 - Admin & Club Head Auth + Public Student Portal Postings

-- User Profiles (only provisioned for Super Admins & Club Heads)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  system_role TEXT NOT NULL DEFAULT 'club_head'
    CHECK (system_role IN ('club_head', 'super_admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- Club Memberships (maps Club Heads to their specific Organization)
CREATE TABLE IF NOT EXISTS public.club_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'head' CHECK (role IN ('head')),
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_club_memberships_user ON public.club_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_club_memberships_org ON public.club_memberships(organization_id);


-- Portal Postings (Recruitments, Events, Workshops, Announcements)
CREATE TABLE IF NOT EXISTS public.portal_postings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  posting_type TEXT NOT NULL
    CHECK (posting_type IN ('recruitment', 'event', 'workshop', 'project_opening', 'announcement')),
  summary TEXT NOT NULL,
  body TEXT,
  apply_url TEXT,
  location TEXT,
  event_date TIMESTAMPTZ,
  deadline TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_portal_postings_org ON public.portal_postings(organization_id);
CREATE INDEX IF NOT EXISTS idx_portal_postings_status ON public.portal_postings(status);
CREATE INDEX IF NOT EXISTS idx_portal_postings_type ON public.portal_postings(posting_type);

-- Slug Redirects (prevents broken URLs if a slug ever changes)
CREATE TABLE IF NOT EXISTS public.slug_redirects (
  old_slug TEXT PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Helper Security Functions (SECURITY DEFINER avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND system_role = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_club_head_of(target_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.club_memberships
    WHERE user_id = auth.uid() AND organization_id = target_org_id
  );
$$;

-- Row-Level Security Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_postings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slug_redirects ENABLE ROW LEVEL SECURITY;

-- 6A. Profiles
CREATE POLICY "Users read own profile or super_admin reads all"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Super admins update profiles"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 6B. Club Memberships (Only Super Admins assign/revoke Club Heads)
CREATE POLICY "Club heads read own membership or super_admin reads all"
  ON public.club_memberships FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Super admins manage club memberships"
  ON public.club_memberships FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 6C. Organizations (ONLY super_admin can mutate; Club Heads cannot edit directory records)
DROP POLICY IF EXISTS "Deny anonymous insert organizations" ON public.organizations;
DROP POLICY IF EXISTS "Deny anonymous update organizations" ON public.organizations;
DROP POLICY IF EXISTS "Deny anonymous delete organizations" ON public.organizations;

CREATE POLICY "Super admins read all organizations including drafts"
  ON public.organizations FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

CREATE POLICY "Super admins insert organizations"
  ON public.organizations FOR INSERT
  TO authenticated
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins update organizations"
  ON public.organizations FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins delete organizations"
  ON public.organizations FOR DELETE
  TO authenticated
  USING (public.is_super_admin());

-- 6D. Portal Postings (Public reads published; Club Heads manage only their own club)
CREATE POLICY "Public read published portal postings"
  ON public.portal_postings FOR SELECT
  USING (
    status = 'published'
    OR public.is_club_head_of(organization_id)
    OR public.is_super_admin()
  );

CREATE POLICY "Club heads create postings for their own club"
  ON public.portal_postings FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (public.is_club_head_of(organization_id) OR public.is_super_admin())
  );

CREATE POLICY "Club heads update postings for their own club"
  ON public.portal_postings FOR UPDATE
  TO authenticated
  USING (public.is_club_head_of(organization_id) OR public.is_super_admin())
  WITH CHECK (public.is_club_head_of(organization_id) OR public.is_super_admin());

CREATE POLICY "Club heads delete postings for their own club"
  ON public.portal_postings FOR DELETE
  TO authenticated
  USING (public.is_club_head_of(organization_id) OR public.is_super_admin());

-- 6E. Slug Redirects
CREATE POLICY "Public read slug redirects"
  ON public.slug_redirects FOR SELECT
  USING (true);

CREATE POLICY "Super admins manage slug redirects"
  ON public.slug_redirects FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
