-- 010_listed_services.sql
-- The confirmed phone records now live in db/providers.verified.json, and the
-- placeholder providers are gone. Knowledge text also stops using the word
-- "verified" toward her: services are described as listed.

delete from providers where name like 'Placeholder %';

update knowledge_entries set
  title = replace(replace(title, 'Verified', 'Listed'), 'verified', 'listed'),
  body = replace(replace(body, 'Verified', 'Listed'), 'verified', 'listed'),
  keywords = (select array_agg(replace(k, 'verified', 'listed')) from unnest(keywords) as k)
where title ilike '%verified%' or body ilike '%verified%' or 'verified' = any(keywords);

update knowledge_entries set
  title = replace(replace(title, 'የተመረመሩ', 'የተዘረዘሩ'), 'የተረጋገጠ', 'የተዘረዘረ'),
  body = replace(replace(replace(replace(body, 'የተመረመሩ', 'የተዘረዘሩ'), 'ተመረመረ', 'ተዘረዘረ'), 'የተረጋገጠ', 'የተዘረዘረ'), 'ተረጋገጠ', 'ተዘረዘረ')
where title like '%መረመረ%' or body like '%መረመረ%' or body like '%ረጋገጠ%';

update opportunities set
  title_en = replace(title_en, 'verified', 'listed'),
  description_en = replace(description_en, 'verified', 'listed'),
  eligibility_en = replace(eligibility_en, 'verified', 'listed'),
  title_am = replace(title_am, 'ተመረመረ', 'ተዘረዘረ'),
  description_am = replace(description_am, 'ተመረመረ', 'ተዘረዘረ')
where coalesce(title_en,'') ilike '%verified%' or coalesce(description_en,'') ilike '%verified%'
   or coalesce(eligibility_en,'') ilike '%verified%' or coalesce(title_am,'') like '%መረመረ%'
   or coalesce(description_am,'') like '%መረመረ%';
