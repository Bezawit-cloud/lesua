-- 013_community_sections.sql
-- Amakirgni controls: the author can switch comments off for their own post.
-- Additive only. The existing reactions table (one reaction per member per
-- post) is reused for the two Amakirgni reactions; no table is rebuilt.
alter table posts add column if not exists comments_disabled boolean not null default false;
