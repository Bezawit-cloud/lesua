-- Milestone 5B: read-only synthetic community.
-- Additive only; no existing table or column is changed or removed.

alter table posts add column if not exists body_am text;
alter table posts add column if not exists body_en text;
alter table comments add column if not exists body_am text;
alter table comments add column if not exists body_en text;

-- One open flag per target/reason. Dismissed flags do not block a later report.
create unique index if not exists content_flags_open_unique
  on content_flags (target_type, target_id, reason)
  where status = 'open';

create index if not exists posts_visible_type_idx
  on posts (type, status, created_at);

create index if not exists comments_visible_post_idx
  on comments (post_id, status, created_at);
