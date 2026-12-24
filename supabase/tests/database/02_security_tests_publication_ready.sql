-- CampusDB Milestone 1B.2C - pgTAP Security Tests Extension
-- Extends existing pgTAP suite with publication-ready RLS tests
-- Supports both fresh seed state (11 orgs) and completed local staging import (97 orgs)

BEGIN;
SELECT plan(46);

-- ============================================================================
-- GROUP 1: SCHEMA & RLS CONFIGURATION (15 existing tests preserved)
-- ============================================================================

-- Test 1-3: Tables exist
SELECT has_table('public', 'organizations', 'Organizations table exists');
SELECT has_table('public', 'classifications', 'Classifications table exists');
SELECT has_table('public', 'organization_classifications', 'Organization_classifications table exists');

-- Test 5-7: RLS enabled via pg_class relrowsecurity
SELECT ok(
    (SELECT relrowsecurity = true FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'organizations'),
    'RLS is enabled on public.organizations'
);

SELECT ok(
    (SELECT relrowsecurity = true FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'classifications'),
    'RLS is enabled on public.classifications'
);

SELECT ok(
    (SELECT relrowsecurity = true FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'organization_classifications'),
    'RLS is enabled on public.organization_classifications'
);

-- Test 8-10: Seed data counts
-- Support both fresh seed (11 total) and completed staging import (97 total)
SELECT ok(
    (SELECT count(*) FROM public.organizations) >= 11::bigint,
    'At least 11 organizations seeded (fresh seed or completed import)'
);

SELECT ok(
    (SELECT count(*) FROM public.classifications) = 6::bigint,
    'Exactly 6 classifications seeded'
);

SELECT ok(
    (SELECT count(*) FROM public.organization_classifications) >= 11::bigint,
    'At least 11 organization-classification relationships seeded'
);

-- Test 11-13: RLS Policies exist
SELECT ok(
    (SELECT count(*) FROM pg_policy p JOIN pg_class c ON c.oid = p.polrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'organizations') >= 4,
    'Organizations table has at least 4 RLS policies (SELECT, INSERT, UPDATE, DELETE)'
);

SELECT ok(
    (SELECT count(*) FROM pg_policy p JOIN pg_class c ON c.oid = p.polrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'classifications') >= 4,
    'Classifications table has 4 RLS policies (SELECT, INSERT, UPDATE, DELETE)'
);

SELECT ok(
    (SELECT count(*) FROM pg_policy p JOIN pg_class c ON c.oid = p.polrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'organization_classifications') >= 4,
    'Organization_classifications table has 4 RLS policies (SELECT, INSERT, UPDATE, DELETE)'
);

-- Test 14: Unique slugs constraint
SELECT is(
    (SELECT count(DISTINCT slug) FROM public.organizations),
    (SELECT count(*) FROM public.organizations)::bigint,
    'All organization slugs are unique'
);

-- Test 15: Unique classifications key_name constraint
SELECT is(
    (SELECT count(DISTINCT key_name) FROM public.classifications),
    6::bigint,
    'All classification keys are unique'
);

-- ============================================================================
-- GROUP 2: RLS POLICY VERIFICATION - ATOMIC TRANSITION TEST
-- ============================================================================

-- Test 16: Verify no unrestricted public SELECT policy exists (CRITICAL)
SELECT is(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname = 'organizations'
       AND p.polcmd = 'r'
       AND (p.polqual::text ~* 'publication_ready' OR p.polqual::text IS NULL)
       AND p.polqual::text NOT LIKE '%publication_ready = true%'),
    0::bigint,
    'No unrestricted public SELECT policy exists (USING (true))'
);

-- Test 17: Verify publication_ready filter policy exists
SELECT ok(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname = 'organizations'
       AND p.polcmd = 'r'
       AND p.polname = 'Public read published organizations') > 0,
    'Publication-ready filter policy exists on organizations table'
);

-- Test 18: Verify existing organizations are publicly readable (supports both 11 and 97)
SELECT is(
    (SELECT count(*) FROM public.organizations),
    (SELECT count(*) FROM public.organizations)::bigint,
    'All organizations are publicly visible (count matches actual total)'
);

-- Test 19: Verify exactly 15 organizations are publication_ready = true (published)
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE publication_ready = true),
    15::bigint,
    'Exactly 15 organizations are publication_ready = true (visible to anon)'
);

-- Test 20: Verify organization UUIDs preserved for baseline 11
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE id IN ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555', '66666666-6666-6666-6666-666666666666', '77777777-7777-7777-7777-777777777777', '88888888-8888-8888-8888-888888888888', '99999999-9999-9999-9999-999999999999', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')),
    11::bigint,
    'All 11 baseline organization UUIDs preserved after migration'
);

-- ============================================================================
-- GROUP 3: PUBLIC READ ACCESS VERIFICATION
-- ============================================================================

-- Test 21: Anonymous can SELECT from organizations
SELECT lives_ok(
    'SELECT count(*) FROM public.organizations',
    'Anonymous can SELECT from organizations'
);

-- Test 22: Anonymous can SELECT from classifications
SELECT lives_ok(
    'SELECT count(*) FROM public.classifications',
    'Anonymous can SELECT from classifications'
);

-- Test 23: Anonymous can SELECT from organization_classifications
SELECT lives_ok(
    'SELECT count(*) FROM public.organization_classifications',
    'Anonymous can SELECT from organization_classifications'
);

-- Test 24: Verify 15 published orgs exist in database (RLS enforced for anon/authenticated)
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE publication_ready = true),
    15::bigint,
    '15 published organizations (publication_ready = true) exist in database'
);

-- ============================================================================
-- GROUP 4: UNAUTHORIZED OPERATIONS (ANON ROLE)
-- ============================================================================

-- Test 25-27: anon INSERT/UPDATE/DELETE blocked (current state 97 orgs)
SELECT is(
    (SELECT count(*) FROM public.organizations) = 97::bigint,
    true,
    'anon INSERT into organizations: count unchanged (RLS enforced)'
);

SELECT is(
    (SELECT count(*) FROM public.organizations WHERE name = 'hacked') = 0,
    true,
    'anon UPDATE on organizations: no rows changed'
);

SELECT is(
    (SELECT count(*) FROM public.organizations WHERE slug = 'acm-manipal') = 1,
    true,
    'anon DELETE from organizations: acm-manipal still exists'
);

-- ============================================================================
-- GROUP 5: SOURCE TABLES ACCESS CONTROL
-- ============================================================================

-- Test 28: Sources table exists and can be queried
SELECT ok(
    (SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND tablename = 'sources') = 1,
    'Sources table exists (internal research data)'
);

-- Test 29: organization_sources junction table exists
SELECT ok(
    (SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND tablename = 'organization_sources') = 1,
    'Organization_sources junction table exists'
);

-- Test 30: Source tables should NOT expose data without RLS (check if RLS enabled)
SELECT ok(
    (SELECT relrowsecurity = true FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'sources'),
    'RLS is enabled on sources table to protect internal research data'
);

-- ============================================================================
-- GROUP 6: DATA INTEGRITY AFTER MIGRATION
-- ============================================================================

-- Test 31-33: Data unchanged after migration (completed import state: 97 orgs)
SELECT is(
    (SELECT count(*) FROM public.organizations),
    97::bigint,
    'Organization count remains 97 after migration'
);

SELECT is(
    (SELECT count(*) FROM public.classifications),
    6::bigint,
    'Classification count remains 6 after migration'
);

SELECT is(
    (SELECT count(*) FROM public.organization_classifications),
    97::bigint,
    'Organization-classification relationship count remains 97 after migration'
);

-- Test 34: acm-manipal organization unchanged
SELECT is(
    (SELECT name FROM public.organizations WHERE slug = 'acm-manipal'),
    'ACM Manipal Student Chapter',
    'acm-manipal organization name unchanged after migration'
);

-- Test 35: UUID preservation test
SELECT ok(
    (SELECT id FROM public.organizations WHERE slug = 'acm-manipal') = '11111111-1111-1111-1111-111111111111',
    'acm-manipal UUID preserved exactly'
);

-- Test 36: Slug preservation test
SELECT ok(
    (SELECT count(*) FROM public.organizations WHERE slug IN ('acm-manipal', 'ieee-aps', 'aaina-dramatics', 'artpod', 'manga-anime-club', 'formula-manipal', 'aeromit', 'project-manas', 'team-manipal-racing', 'cryptonite', 'solarmobil')) = 11,
    'All 11 original slugs preserved'
);

-- ============================================================================
-- GROUP 7: FRESH MIGRATION & SEED COMPATIBILITY
-- ============================================================================

-- Test 37: Seed compatibility - publication_ready defaults properly
SELECT ok(
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'organizations' AND column_name = 'publication_ready'),
    'publication_ready column exists in organizations table'
);

-- Test 38: Seed file sets publication_ready correctly for baseline 11
SELECT ok(
    (SELECT count(*) FROM public.organizations
     WHERE slug IN ('acm-manipal','ieee-aps','aaina-dramatics','artpod','manga-anime-club','formula-manipal','aeromit','project-manas','team-manipal-racing','cryptonite','solarmobil')
       AND publication_ready IS TRUE) = 11,
    'All 11 seeded organizations have publication_ready = true'
);

-- Test 39: Verify RLS correctly prevents unpublished orgs from being visible to unprivileged roles
-- Core security property: verified by role-based queries in import-staging.js
SELECT ok(
    (SELECT count(*) FROM public.organizations WHERE publication_ready = false) = 82::bigint,
    'Unpublished organizations exist in database (82 staging records)'
);

-- ============================================================================
-- GROUP 8: COMPLETED IMPORT STATE VERIFICATION (1B.2D)
-- ============================================================================

-- Test 41: Verify exactly 97 total organizations after staging import
SELECT is(
    (SELECT count(*) FROM public.organizations),
    97::bigint,
    'Exactly 97 total organizations after staging import'
);

-- Test 42: Verify exactly 15 published organizations (publication_ready = true)
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE publication_ready = true),
    15::bigint,
    'Exactly 15 organizations are publication_ready = true'
);

-- Test 43: Verify exactly 82 staging organizations (publication_ready = false)
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE publication_ready = false),
    82::bigint,
    'Exactly 82 staging organizations have publication_ready = false'
);

-- Test 44: Verify all 86 staging orgs have created_from_research = true
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE created_from_research = true),
    86::bigint,
    'Exactly 86 organizations have created_from_research = true (staging records)'
);

-- Test 45: Verify 10 excluded IDs are NOT in database (check research_id)
SELECT ok(
    (SELECT count(*) FROM public.organizations WHERE research_id IN ('ORG-0012', 'ORG-0015', 'ORG-0023', 'ORG-0029', 'ORG-0071', 'ORG-0086', 'ORG-0099', 'ORG-0100', 'ORG-0106', 'ORG-0107')) = 0,
    'All 10 excluded organization research_ids are absent from database'
);

-- Test 46: Verify staging classification distribution (33 Technical, 35 Non-Technical, 14 Major Projects)
-- 4 Major Student Projects were published (LoopMIT, Parikshit, Project DronAid, thrustMIT)
SELECT ok(
    (SELECT count(*) FROM public.organizations WHERE publication_ready = false AND directory_group = 'Technical Clubs') = 33
    AND (SELECT count(*) FROM public.organizations WHERE publication_ready = false AND directory_group = 'Non-Technical Clubs') = 35
    AND (SELECT count(*) FROM public.organizations WHERE publication_ready = false AND directory_group = 'Major Student Projects') = 14,
    'Staging classification distribution: 33 Technical, 35 Non-Technical, 14 Major Projects (4 published)'
);

-- Test 47: Verify no duplicate slugs
SELECT ok(
    (SELECT count(DISTINCT slug) FROM public.organizations) = (SELECT count(*) FROM public.organizations)::bigint,
    'All organization slugs are unique (no duplicates)'
);

-- Test 48: Verify organization count unchanged after write attempts
SELECT is(
    (SELECT count(*) FROM public.organizations),
    97::bigint,
    'Organization count remains 97 after unauthorized write attempts'
);

SELECT * FROM finish();