-- 008_rename_lesua.sql
-- Renames the product from "Leswa" / "ለስዋ" to "Lesua" / "ለሷ" inside
-- already-seeded rows, so an existing database matches the updated seed.
-- Internal identifiers (table, column, header, cookie and storage names,
-- including relationship_with_leswa) are intentionally untouched.
-- Re-running is safe: replace() is a no-op once the text is renamed.

-- Assistant knowledge entries (one language per row).
update knowledge_entries set
  title = replace(title, 'ለስዋ', 'ለሷ'),
  body = replace(body, 'ለስዋ', 'ለሷ'),
  keywords = (select array_agg(replace(k, 'ለስዋ', 'ለሷ')) from unnest(keywords) as k)
where language = 'am'
  and (title like '%ለስዋ%' or body like '%ለስዋ%' or 'ለስዋ' = any(keywords));

update knowledge_entries set
  title = replace(title, 'Leswa', 'Lesua'),
  body = replace(body, 'Leswa', 'Lesua'),
  keywords = (select array_agg(replace(k, 'leswa', 'lesua')) from unnest(keywords) as k)
where language = 'en'
  and (title ilike '%leswa%' or body ilike '%leswa%' or 'leswa' = any(keywords));

-- Binawkew cards.
update knowledge_cards set
  title = replace(title, 'ለስዋ', 'ለሷ'),
  body = replace(body, 'ለስዋ', 'ለሷ'),
  card_text = replace(card_text, 'ለስዋ', 'ለሷ'),
  detail_text = replace(detail_text, 'ለስዋ', 'ለሷ'),
  card_label = replace(card_label, 'ለስዋ', 'ለሷ'),
  source_note = replace(source_note, 'ለስዋ', 'ለሷ')
where language = 'am';

update knowledge_cards set
  title = replace(title, 'Leswa', 'Lesua'),
  body = replace(body, 'Leswa', 'Lesua'),
  card_text = replace(card_text, 'Leswa', 'Lesua'),
  detail_text = replace(detail_text, 'Leswa', 'Lesua'),
  card_label = replace(card_label, 'Leswa', 'Lesua'),
  source_note = replace(source_note, 'Leswa', 'Lesua')
where language = 'en';

-- Community posts and replies.
update posts set
  body = replace(body, 'ለስዋ', 'ለሷ'),
  body_am = replace(body_am, 'ለስዋ', 'ለሷ'),
  body_en = replace(body_en, 'Leswa', 'Lesua')
where body like '%ለስዋ%' or coalesce(body_am, '') like '%ለስዋ%' or coalesce(body_en, '') like '%Leswa%';

update comments set
  body = replace(body, 'ለስዋ', 'ለሷ'),
  body_am = replace(body_am, 'ለስዋ', 'ለሷ'),
  body_en = replace(body_en, 'Leswa', 'Lesua')
where body like '%ለስዋ%' or coalesce(body_am, '') like '%ለስዋ%' or coalesce(body_en, '') like '%Leswa%';

-- Her Opportunities listings.
update opportunities set
  title_am = replace(title_am, 'ለስዋ', 'ለሷ'),
  organization_am = replace(organization_am, 'ለስዋ', 'ለሷ'),
  description_am = replace(description_am, 'ለስዋ', 'ለሷ'),
  eligibility_am = replace(eligibility_am, 'ለስዋ', 'ለሷ'),
  cost_am = replace(cost_am, 'ለስዋ', 'ለሷ'),
  location_am = replace(location_am, 'ለስዋ', 'ለሷ'),
  title_en = replace(title_en, 'Leswa', 'Lesua'),
  organization_en = replace(organization_en, 'Leswa', 'Lesua'),
  description_en = replace(description_en, 'Leswa', 'Lesua'),
  eligibility_en = replace(eligibility_en, 'Leswa', 'Lesua'),
  cost_en = replace(cost_en, 'Leswa', 'Lesua'),
  location_en = replace(location_en, 'Leswa', 'Lesua')
where title_am like '%ለስዋ%' or coalesce(organization_am, '') like '%ለስዋ%'
   or coalesce(description_am, '') like '%ለስዋ%' or coalesce(eligibility_am, '') like '%ለስዋ%'
   or coalesce(cost_am, '') like '%ለስዋ%' or coalesce(location_am, '') like '%ለስዋ%'
   or title_en ilike '%leswa%' or coalesce(organization_en, '') ilike '%leswa%'
   or coalesce(description_en, '') ilike '%leswa%' or coalesce(eligibility_en, '') ilike '%leswa%'
   or coalesce(cost_en, '') ilike '%leswa%' or coalesce(location_en, '') ilike '%leswa%';

-- Provider descriptions ({am, en} JSON).
update providers set
  description = replace(replace(description::text, 'ለስዋ', 'ለሷ'), 'Leswa', 'Lesua')::jsonb
where description::text like '%ለስዋ%' or description::text ilike '%leswa%';

-- Case codes are shown to her, so the seeded demo codes follow the new name.
update reports set case_code = replace(case_code, 'LESWA-DEMO', 'LESUA-DEMO')
where case_code like 'LESWA-DEMO%';
