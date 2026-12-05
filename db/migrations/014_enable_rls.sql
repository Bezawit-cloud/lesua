-- 014_enable_rls.sql
-- Supabase exposes the public schema through its REST API with the anon key.
-- Enable row level security on every table and add no policies, so anon and
-- authenticated keys can read nothing.
--
-- The application connects with the postgres role (Supabase session pooler),
-- which bypasses RLS. This is deliberate: the server is the only data path.
-- Re-running is safe because enabling RLS twice is a no-op.
do $$
declare
  target record;
begin
  for target in
    select tablename
    from pg_tables
    where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', target.tablename);
  end loop;
end
$$;
