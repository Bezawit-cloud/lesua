-- 009_binawkew_sources.sql
-- Binawkew cards carry a small source line (publisher + link). Every shipped
-- card must have a working source URL.
alter table knowledge_cards add column if not exists source_url text;
