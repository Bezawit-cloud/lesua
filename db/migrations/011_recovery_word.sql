-- 011_recovery_word.sql
-- Optional personal recovery word. Only a bcrypt hash is stored; the word
-- itself is never kept, and no identity is linked to it.
alter table reports add column if not exists recovery_hash text;
