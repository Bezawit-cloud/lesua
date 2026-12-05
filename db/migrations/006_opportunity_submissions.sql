-- Milestone 6B-2: Share an Opportunity and the admin review queue.
-- Additive only; opportunity_submissions and opportunity_flags already exist.

alter table opportunity_submissions add column if not exists language text default 'am';

create index if not exists opportunity_submissions_status_idx
  on opportunity_submissions (status, created_at);

create index if not exists opportunity_flags_listing_open_idx
  on opportunity_flags (opportunity_id)
  where status = 'open';
