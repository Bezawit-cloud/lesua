-- 012_common_question_keywords.sql
-- Add the everyday words used by the four Common questions to the matching
-- entries. Only keywords change; bodies, answers and retrieval stay the same.

update knowledge_entries
set keywords = keywords || array(
  select word from unnest(array['counts']) as word where not word = any(keywords)
)
where id = 'e1000000-0000-4000-8000-000000000022';

update knowledge_entries
set keywords = keywords || array(
  select word from unnest(array['ምንድን']) as word where not word = any(keywords)
)
where id = 'e1000000-0000-4000-8000-000000000021';

update knowledge_entries
set keywords = keywords || array(
  select word from unnest(array['ማመልከት', 'አለብኝ']) as word where not word = any(keywords)
)
where id = 'e1000000-0000-4000-8000-000000000007';

update knowledge_entries
set keywords = keywords || array(
  select word from unnest(array['ጓደኛዬን', 'ልደግፋት']) as word where not word = any(keywords)
)
where id = 'e1000000-0000-4000-8000-000000000015';

update knowledge_entries
set keywords = keywords || array(
  select word from unnest(array['ጥፋቱ']) as word where not word = any(keywords)
)
where id = 'e1000000-0000-4000-8000-000000000001';
