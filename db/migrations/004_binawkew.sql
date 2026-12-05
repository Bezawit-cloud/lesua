-- Milestone 6A: Binawkew story cards and motivation lines.
-- Additive only.

alter table knowledge_cards add column if not exists kind text default 'story';
alter table knowledge_cards add column if not exists card_text text;
alter table knowledge_cards add column if not exists detail_text text;
alter table knowledge_cards add column if not exists motivation_id uuid;
alter table knowledge_cards add column if not exists content_warning boolean default false;
alter table knowledge_cards add column if not exists source_note text;
alter table knowledge_cards add column if not exists review_status text default 'draft';
alter table knowledge_cards add column if not exists card_label text;

create index if not exists knowledge_cards_kind_language_idx
  on knowledge_cards (kind, language, position);
