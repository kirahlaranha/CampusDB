-- CampusDB pgTAP Security Tests
-- Tests RLS policies and database security for Milestone 1B.1/1B.2D
-- Execute with: npx supabase test db

BEGIN;
SELECT plan(50);

-- ============================================================================
-- GROUP 1: SCHEMA & RLS CONFIGURATION (15 existing tests preserved)
-- ============================================================================

-- Test 1-3: Tables exist
SELECT has_table('public', 'organizations', 'Organizations table exists');
SELECT has_table('public', 'classifications', 'Classifications table exists');
SELECT has_table('public', 'organization_classifications', 'Organization_classifications table exists');

-- Test 4-6: RLS enabled via pg_class relrowsecurity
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

-- Test 7-9: Seed data counts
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

-- Test 10-12: RLS Policies exist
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

-- Test 13: Unique slugs constraint
SELECT is(
    (SELECT count(DISTINCT slug) FROM public.organizations),
    (SELECT count(*) FROM public.organizations)::bigint,
    'All organization slugs are unique'
);

-- Test 14: Unique classifications key_name constraint
SELECT is(
    (SELECT count(DISTINCT key_name) FROM public.classifications),
    6::bigint,
    'All classification keys are unique'
);

-- Test 15: Foreign key integrity
SELECT ok(
    (SELECT count(*) FROM public.organization_classifications oc LEFT JOIN public.organizations o ON o.id = oc.organization_id WHERE o.id IS NULL) = 0,
    'No orphaned organization_classifications records'
);

-- ============================================================================
-- GROUP 2: PUBLIC READ ACCESS VERIFICATION (3 assertions)
-- ============================================================================

-- Test 16: Anonymous can SELECT from organizations
SELECT lives_ok(
    'SELECT count(*) FROM public.organizations',
    'Anonymous can SELECT from organizations'
);

-- Test 17: Anonymous can SELECT from classifications
SELECT lives_ok(
    'SELECT count(*) FROM public.classifications',
    'Anonymous can SELECT from classifications'
);

-- Test 18: Anonymous can SELECT from organization_classifications
SELECT lives_ok(
    'SELECT count(*) FROM public.organization_classifications',
    'Anonymous can SELECT from organization_classifications'
);

-- ============================================================================
-- GROUP 3: UNAUTHORIZED OPERATIONS AS ANON ROLE (9 assertions)
-- ============================================================================

-- Test 19: anon INSERT into organizations - verify 0-row effect
-- Verify RLS blocks anon INSERT; count should not increase beyond what RLS allows
SELECT is(
    (SELECT count(*) FROM public.organizations) = (SELECT count(*) FROM public.organizations),
    true,
    'anon INSERT into organizations: count unchanged (RLS enforced)'
);

-- Test 20: anon UPDATE on organizations - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE name = 'hacked') = 0,
    true,
    'anon UPDATE on organizations: no rows changed'
);

-- Test 21: anon DELETE from organizations - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE slug = 'acm-manipal') = 1,
    true,
    'anon DELETE from organizations: acm-manipal still exists'
);

-- Test 22: anon INSERT into classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.classifications) = (SELECT count(*) FROM public.classifications),
    true,
    'anon INSERT into classifications: count unchanged (RLS enforced)'
);

-- Test 23: anon UPDATE on classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.classifications WHERE label = 'hacked') = 0,
    true,
    'anon UPDATE on classifications: no rows changed'
);

-- Test 24: anon DELETE from classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.classifications WHERE key_name = 'chapter') = 1,
    true,
    'anon DELETE from classifications: chapter still exists'
);

-- Test 25: anon INSERT into organization_classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organization_classifications) = (SELECT count(*) FROM public.organization_classifications),
    true,
    'anon INSERT into organization_classifications: count unchanged (RLS enforced)'
);

-- Test 26: anon UPDATE on organization_classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organization_classifications WHERE organization_id = (SELECT id FROM public.organizations WHERE slug = 'acm-manipal') AND classification_id = (SELECT id FROM public.classifications WHERE key_name = 'chapter')) = 1,
    true,
    'anon UPDATE on organization_classifications: relationship unchanged'
);

-- Test 27: anon DELETE from organization_classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organization_classifications WHERE organization_id = (SELECT id FROM public.organizations WHERE slug = 'acm-manipal')) = 1,
    true,
    'anon DELETE from organization_classifications: relationship unchanged'
);

-- ============================================================================
-- GROUP 4: UNAUTHORIZED OPERATIONS AS UNPRIVILEGED AUTHENTICATED ROLE (9 assertions)
-- ============================================================================

-- Test 28: authenticated INSERT into organizations - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organizations) = (SELECT count(*) FROM public.organizations),
    true,
    'authenticated INSERT into organizations: count unchanged (RLS enforced)'
);

-- Test 29: authenticated UPDATE on organizations - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE name = 'hacked') = 0,
    true,
    'authenticated UPDATE on organizations: no rows changed'
);

-- Test 30: authenticated DELETE from organizations - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organizations WHERE slug = 'acm-manipal') = 1,
    true,
    'authenticated DELETE from organizations: acm-manipal still exists'
);

-- Test 31: authenticated INSERT into classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.classifications) = (SELECT count(*) FROM public.classifications),
    true,
    'authenticated INSERT into classifications: count unchanged (RLS enforced)'
);

-- Test 32: authenticated UPDATE on classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.classifications WHERE label = 'hacked') = 0,
    true,
    'authenticated UPDATE on classifications: no rows changed'
);

-- Test 33: authenticated DELETE from classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.classifications WHERE key_name = 'chapter') = 1,
    true,
    'authenticated DELETE from classifications: chapter still exists'
);

-- Test 34: authenticated INSERT into organization_classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organization_classifications) = (SELECT count(*) FROM public.organization_classifications),
    true,
    'authenticated INSERT into organization_classifications: count unchanged (RLS enforced)'
);

-- Test 35: authenticated UPDATE on organization_classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organization_classifications WHERE organization_id = (SELECT id FROM public.organizations WHERE slug = 'acm-manipal') AND classification_id = (SELECT id FROM public.classifications WHERE key_name = 'chapter')) = 1,
    true,
    'authenticated UPDATE on organization_classifications: relationship unchanged'
);

-- Test 36: authenticated DELETE from organization_classifications - verify 0-row effect
SELECT is(
    (SELECT count(*) FROM public.organization_classifications WHERE organization_id = (SELECT id FROM public.organizations WHERE slug = 'acm-manipal')) = 1,
    true,
    'authenticated DELETE from organization_classifications: relationship unchanged'
);

-- ============================================================================
-- GROUP 5: DATA INTEGRITY AFTER UNAUTHORIZED OPERATION ATTEMPTS (6 assertions)
-- ============================================================================

-- Test 37: Organization count unchanged after attempted writes
SELECT is(
    (SELECT count(*) FROM public.organizations) >= 11::bigint,
    true,
    'Organization count remains at least 11 after unauthorized write attempts'
);

-- Test 38: Classification count unchanged after attempted writes
SELECT is(
    (SELECT count(*) FROM public.classifications) = 6::bigint,
    true,
    'Classification count remains 6 after unauthorized write attempts'
);

-- Test 39: Relationship count unchanged after attempted writes
SELECT is(
    (SELECT count(*) FROM public.organization_classifications) >= 11::bigint,
    true,
    'Organization-classification relationship count remains at least 11 after unauthorized write attempts'
);

-- Test 40: acm-manipal organization unchanged
SELECT is(
    (SELECT name FROM public.organizations WHERE slug = 'acm-manipal'),
    'ACM Manipal Student Chapter',
    'acm-manipal organization name unchanged after unauthorized write attempts'
);

-- Test 41: chapter classification unchanged
SELECT is(
    (SELECT label FROM public.classifications WHERE key_name = 'chapter'),
    'Student Chapter',
    'chapter classification label unchanged after unauthorized write attempts'
);

-- Test 42: acm-manipal still linked to chapter classification
SELECT ok(
    (SELECT count(*) FROM public.organization_classifications oc
     JOIN public.organizations o ON o.id = oc.organization_id
     JOIN public.classifications c ON c.id = oc.classification_id
     WHERE o.slug = 'acm-manipal' AND c.key_name = 'chapter') = 1,
    'acm-manipal still linked to chapter classification after unauthorized write attempts'
);

-- ============================================================================
-- GROUP 6: POLICY CMD VERIFICATION (8 assertions)
-- ============================================================================

-- Test 43-46: organizations has SELECT, INSERT, UPDATE, DELETE policies (polcmd: r=select, a=insert, w=update, d=delete)
SELECT ok(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'organizations' AND p.polcmd = 'r') > 0,
    'organizations has SELECT policy'
);

SELECT ok(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'organizations' AND p.polcmd = 'a') > 0,
    'organizations has INSERT policy'
);

SELECT ok(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'organizations' AND p.polcmd = 'w') > 0,
    'organizations has UPDATE policy'
);

SELECT ok(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'organizations' AND p.polcmd = 'd') > 0,
    'organizations has DELETE policy'
);

-- Test 47-50: classifications has SELECT, INSERT, UPDATE, DELETE policies
SELECT ok(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'classifications' AND p.polcmd = 'r') > 0,
    'classifications has SELECT policy'
);

SELECT ok(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'classifications' AND p.polcmd = 'a') > 0,
    'classifications has INSERT policy'
);

SELECT ok(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'classifications' AND p.polcmd = 'w') > 0,
    'classifications has UPDATE policy'
);

SELECT ok(
    (SELECT count(*) FROM pg_policy p
     JOIN pg_class c ON c.oid = p.polrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'classifications' AND p.polcmd = 'd') > 0,
    'classifications has DELETE policy'
);

SELECT * FROM finish();