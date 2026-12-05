-- Milestone 6B-1: Her Opportunities browse side.
-- Additive only; the B4 tables already exist in 001_init.sql.

alter table opportunities add column if not exists title_am text;
alter table opportunities add column if not exists title_en text;
alter table opportunities add column if not exists organization_am text;
alter table opportunities add column if not exists organization_en text;
alter table opportunities add column if not exists description_am text;
alter table opportunities add column if not exists description_en text;
alter table opportunities add column if not exists eligibility_am text;
alter table opportunities add column if not exists eligibility_en text;
alter table opportunities add column if not exists cost_am text;
alter table opportunities add column if not exists cost_en text;
alter table opportunities add column if not exists location_am text;
alter table opportunities add column if not exists location_en text;

-- Flags are open until an admin reviews them. Three open flags hide a listing.
alter table opportunity_flags add column if not exists status text default 'open';

create index if not exists opportunities_visible_idx
  on opportunities (status, deadline, category);

create index if not exists opportunity_flags_open_idx
  on opportunity_flags (opportunity_id)
  where status = 'open';
