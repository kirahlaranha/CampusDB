-- Additive and safe to rerun. Existing postings start untagged.
begin;
alter table public.portal_postings
  add column if not exists branch_tags text[] not null default '{}',
  add column if not exists interest_tags text[] not null default '{}';

-- A record may describe all branches or list individual branches.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.portal_postings'::regclass
      and conname = 'portal_postings_all_branches'
  ) then
    alter table public.portal_postings add constraint portal_postings_all_branches
      check (not (branch_tags @> array['All Branches']::text[]) or cardinality(branch_tags) = 1);
  end if;
end $$;
notify pgrst, 'reload schema';
commit;
