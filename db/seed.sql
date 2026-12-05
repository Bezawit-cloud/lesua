-- Synthetic seed data only. No real people, no real phone numbers.
-- Every provider is a placeholder: phone is NULL, verification is NULL.
-- The prohibited numbers from plan.md appear nowhere in this file.
-- Re-running is safe: rows use fixed UUIDs and ON CONFLICT DO NOTHING.
-- Dates are fixed so the seed is reproducible.

insert into providers
  (id, name, category, description, services, languages, phone, website, hours,
   public_location, city, accepts_referrals, verified_on, verified_how, is_active)
values
  (
    '66666666-6666-4666-8666-666666666666',
    'Simulated Recipient (demo)',
    array['legal', 'psychosocial', 'medical', 'protection', 'police_info'],
    '{"am":"ምሳሌ ተቀባይ። በዚህ ማሳያ ውስጥ ብቻ ነው፤ እውነተኛ ድርጅት አይደለም።","en":"A simulated recipient for this demo. It is not a real organization and no person receives these requests.","om":"Fudhatama agarsiisaa kanaaf qofa. Dhaabbata dhugaa miti.","ti":"ንዚ መርኣያ ጥራይ። ናይ ሓቂ ውድብ ኣይኮነን።"}'::jsonb,
    array['support_request'],
    array['am', 'en', 'om', 'ti'],
    null, 'https://example.invalid/simulated-recipient', 'Demo only',
    'Simulated inbox (demo)', 'Addis Ababa',
    true, null, null, true
  )
on conflict (id) do nothing;

insert into reports
  (id, case_code, pin_hash, pathway, age_group, language, is_simulated, created_on)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'LESUA-DEMO-001', null, 'support_request', '25-34', 'am', true, '2026-11-28'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'LESUA-DEMO-002', null, 'support_request', '18-24', 'en', true, '2026-11-28'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'LESUA-DEMO-003', null, 'support_request', '35-44', 'am', true, '2026-11-29')
on conflict (id) do nothing;

insert into referrals
  (id, report_id, destination_id, channel, need, fields_shared, payload_enc, status, acknowledged_on, created_on)
values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '66666666-6666-4666-8666-666666666666', 'telegram', 'legal', array['age_group', 'district'], null, 'submitted', null, '2026-11-28'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '66666666-6666-4666-8666-666666666666', 'telegram', 'psychosocial', array['age_group'], null, 'submitted', null, '2026-11-28'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', '66666666-6666-4666-8666-666666666666', 'telegram', 'medical', array['age_group', 'need_summary'], null, 'submitted', null, '2026-11-28'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', '66666666-6666-4666-8666-666666666666', 'ussd', 'protection', array['age_group'], null, 'submitted', null, '2026-11-29')
on conflict (id) do nothing;

insert into consent_records
  (id, referral_id, fields_consented, consent_text_version, consented_on)
values
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', array['age_group', 'district'], 'demo-v1', '2026-11-28'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', array['age_group'], 'demo-v1', '2026-11-28'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc3', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3', array['age_group', 'need_summary'], 'demo-v1', '2026-11-28'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc4', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4', array['age_group'], 'demo-v1', '2026-11-29')
on conflict (id) do nothing;

insert into status_events
  (id, referral_id, status, note, created_on)
values
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd1', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', 'submitted', 'Synthetic seed: submitted only.', '2026-11-28'),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd2', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', 'submitted', 'Synthetic seed: submitted only.', '2026-11-28'),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd3', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3', 'submitted', 'Synthetic seed: submitted only.', '2026-11-28'),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd4', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4', 'submitted', 'Synthetic seed: submitted only.', '2026-11-29')
on conflict (id) do nothing;

-- Milestone 4B starter knowledge. Every row is a draft with no reviewer.
-- These are plain-language placeholders for the demo. They deliberately avoid
-- laws, procedures, medical advice, phone numbers, organization names and
-- digits. Native-speaker and legal review are tracked in
-- docs/KNOWLEDGE_TODO.md.

insert into knowledge_entries
  (id, collection, topic_tile, language, title, body, keywords, source, reviewed_by, reviewed_on, status)
values
  (
    'e1000000-0000-4000-8000-000000000001', 'gbv', 'understanding', 'am',
    'ጥቃት ምን ሊመስል ይችላል',
    'ጥቃት መደበደብ ብቻ አይደለም። ማስፈራራት፣ መጮህ፣ ገንዘብ ወይም መንቀሳቀስን መቆጣጠር፣ በኃይል ወሲብ መጠየቅ፣ ወይም ሰውን ማስፈራራት ጥቃት ነው። በቤት፣ በሥራ፣ በሕዝብ ወይም በመስመር ላይ ሊሆን ይችላል። ጥፋቱ በተጎዳችው ሰው ላይ አይደለም። ዛሬ ምን ማድረግ እንዳለብሽ መወሰን የለብሽም።',
    array['ጥቃት', 'ድብደባ', 'ማስፈራራት', 'መቆጣጠር', 'ጾታዊ', 'ስድብ', 'ፍርሃት', 'ጉዳት', 'ጥፋት', 'ጥፋቱ'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000002', 'gbv', 'understanding', 'en',
    'What violence can look like',
    'Violence is not only hitting. It can be threats, shouting, controlling money or movement, forcing sex, or making someone afraid. It can happen at home, at work, in public, or online. It is never the fault of the person who is hurt. You do not have to decide today what to do.',
    array['violence', 'abuse', 'hitting', 'threats', 'shouting', 'control', 'money', 'sex', 'fear', 'fault', 'harm', 'gbv'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000003', 'about', 'understanding', 'am',
    'ለሷ ምን ማድረግ ትችላለች',
    'ለሷ አማራጮችን በቀላል ቋንቋ ታብራራለች። እሷ የአስቸኳይ ጊዜ አገልግሎት፣ ጠበቃ፣ ሐኪም ወይም አማካሪ አይደለችም። ማንንም ልትደውል፣ ሪፖርት ልትልክ ወይም አገልግሎት እንደሚመልስ ልትጠብቅ አትችልም። የተረጋገጡ አገልግሎቶች ሲኖሩ ታሳያለች፤ የተገመገመ መረጃ ከሌላትም ትናገራለች።',
    array['ለሷ', 'አጋዥ', 'መረጃ', 'ማብራሪያ', 'አስቸኳይ', 'ጠበቃ', 'ሐኪም', 'አማካሪ', 'ድጋፍ'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000004', 'about', 'understanding', 'en',
    'What Lesua can and cannot do',
    'Lesua explains options in plain language. It is not an emergency service, a lawyer, a doctor, or a counsellor. It cannot call anyone, send a report, or promise that a service will answer. It shows listed services when they exist, and it says when it does not have reviewed information.',
    array['lesua', 'assistant', 'information', 'explanation', 'emergency', 'lawyer', 'doctor', 'counsellor', 'support', 'limits'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000005', 'safety', 'advice', 'am',
    'በስልክና በውይይት ደህንነት',
    'የተጋራ ስልክ ላይ አደጋን መቀነስ ትችያለሽ። የመቆለፊያ ስክሪንና የግል መግቢያ ተጠቀሚ። ከከባድ ውይይት በኋላ ውይይቱን አጽጂ። ፈጣን መውጫና ወደ ሽፋን መቀየር የለሷን ውይይት ያጸዳሉ። ቴሌግራም የውይይት ታሪክ ይይዛል፤ መለያውንም ያሳያል፤ ስለዚህ ደህንነቱ ሲመች ውይይቱን አጽጂ ወይም ደብቂ። ስልክሽን የሚያውቅ ሰው አሁንም ሊያይ ይችላል፤ በዚህ መሠረት አቅድሽ።',
    array['ስልክ', 'ስልኬን', 'ስልክሽ', 'ውይይት', 'ግላዊነት', 'ቴሌግራም', 'ታሪክ', 'መቆለፊያ', 'መውጫ', 'ማጽዳት', 'ደህንነት', 'ተጋሪ', 'መደበቅ'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000006', 'safety', 'advice', 'en',
    'Safer phone and chat habits',
    'You can reduce risk on a shared phone. Use a lock screen and a private entry. Clear the chat after hard conversations. Quick exit and switch to cover clear the Lesua conversation. Telegram still keeps chat history and shows the account, so clear or hide the chat when it is safe to do so. A person who knows your phone may still see things, so plan around that.',
    array['phone', 'chat', 'privacy', 'telegram', 'history', 'account', 'lock', 'cover', 'quick', 'exit', 'clear', 'hide', 'shared', 'safe'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000007', 'procedures', 'reporting', 'am',
    'ሪፖርት ማድረግ የአንቺ ምርጫ ነው',
    'ሪፖርት ማድረግ እንዳለብሽና ለማን እንደምታደርጊ አንቺ ትወስኛለሽ። ያለ ሪፖርትም ድጋፍ ማግኘት ይቻላል። ሪፖርት ዛሬ መደረግ የለበትም። ሪፖርት ብታደርጊ የትኞቹን ዝርዝሮች እንደምታጋሪ መምረጥ ትችያለሽ። ለሷ በራሷ ምንም አትልክም፤ ተቀባይም አትመርጥም።',
    array['ሪፖርት', 'ማድረግ', 'ምርጫ', 'መወሰን', 'መምረጥ', 'መጋራት', 'ድጋፍ', 'ተቀባይ', 'ፖሊስ', 'ዝርዝር', 'ማመልከት', 'አለብኝ'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000008', 'procedures', 'reporting', 'en',
    'Reporting is your choice',
    'You decide whether to report and to whom. Support is possible without a report. Reporting does not have to happen today. If you report, you can choose which details to share. Lesua does not send anything by itself and does not pick a recipient for you.',
    array['report', 'reporting', 'choice', 'choose', 'decide', 'share', 'support', 'recipient', 'details', 'police', 'today'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000009', 'safety', 'advice', 'am',
    'የገንዘብና የሥራ ደህንነት',
    'አንድ ሰው በሌላ ሰው ላይ ሥልጣን ለማስጠበቅ ገንዘብን ሊቆጣጠር ይችላል። ደህንነቱ ሲመች አስፈላጊ ሰነዶችንና የተወሰነ ገንዘብ በቀላሉ በምታገኚበት ቦታ አስቀምጪ። በሥራ ቦታ የሰዓት፣ የክፍያና የመልእክት መዝገብ አስቀምጪ። ስለ ደመወዝና ስለ ሥራ ሁኔታ መጠየቅ ትችያለሽ። ለሷ ሥራ ወይም ብድር አትሰጥም፤ ገንዘብም አትጠይቅም።',
    array['ገንዘብ', 'ሥራ', 'ደመወዝ', 'ክፍያ', 'ብድር', 'መቆጣጠር', 'ሰነድ', 'መዝገብ', 'ቀጣሪ', 'ሰዓት', 'መልእክት'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000010', 'safety', 'advice', 'en',
    'Money and work safety',
    'Someone may control money to keep power over another person. Keep important papers and some money where you can reach them if it is safe. At work, keep a record of hours, pay, and messages. You can ask about pay and working conditions. Lesua does not promise a job or a loan and does not ask for payment.',
    array['money', 'work', 'job', 'pay', 'salary', 'loan', 'control', 'power', 'papers', 'record', 'employer', 'hours', 'messages', 'payment'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000011', 'legal', 'rights', 'am',
    'መብቶችሽ በቀላል ቋንቋ',
    'ደህንነትሽ የተጠበቀ ሆኖ መኖርና በአክብሮት መታየት መብትሽ ነው። በሰውነትሽና በመረጃሽ ላይ ምን እንደሚሆን መወሰን መብትሽ ነው። ለማንኛውም ነገር ከመስማማትሽ በፊት ጥያቄ መጠየቅ ትችያለሽ። ይህ አጠቃላይ መረጃ ነው፤ የሕግ ምክር አይደለም። እውነተኛ የሕግ ጥያቄ ካለሽ በድጋፍ ፈልጊ ውስጥ የተዘረዘረ የሕግ አገልግሎት ፈልጊ።',
    array['መብት', 'መብቶች', 'መብቶቼ', 'መብትሽ', 'አክብሮት', 'ደህንነት', 'ሰውነት', 'መረጃ', 'ስምምነት', 'ሕግ', 'ምክር', 'ጥያቄ', 'ፍርድ'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000012', 'legal', 'rights', 'en',
    'Your rights, in plain language',
    'You have the right to be safe and to be treated with respect. You have the right to decide what happens with your body and your information. You can ask questions before you agree to anything. This is general information, not legal advice. For a real legal question, look for a listed legal service in Find Support.',
    array['rights', 'right', 'respect', 'safety', 'body', 'information', 'consent', 'agree', 'legal', 'advice', 'questions', 'court'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000013', 'procedures', 'finding_help', 'am',
    'የተዘረዘረ ድጋፍ መፈለግ',
    'ድጋፍ ፈልጊ አገልግሎቶችን ከተመረመሩበት ቀን ጋር ያሳያል። የተዘረዘረ አገልግሎት በዚያ ምርመራ ያለፈ ስልክ ወይም አድራሻ አለው። አገልግሎቶች ሊቀየሩ ይችላሉ፤ ስለዚህ የታዩትን ዝርዝሮች ብቻ ተጠቀሚ። አገልግሎት ካልመለሰ ሌላውን ሞክሪ እና የምታምኚውን ሰው ንገሪ። ለሷ ሁሉም አገልግሎት ዛሬ ይገኛል ብላ ልትጠብቅ አትችልም።',
    array['ድጋፍ', 'አገልግሎት', 'ተረጋግጧል', 'ስልክ', 'አድራሻ', 'መፈለግ', 'እርዳታ', 'መተማመን', 'ቀን', 'ምርመራ'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000014', 'procedures', 'finding_help', 'en',
    'Looking for listed help',
    'Find Support lists services with the date they were checked. A listed service has a phone or address that passed that check. Services can change, so use only the details shown. If a service does not answer, try another one and tell someone you trust. Lesua cannot promise that every service is available today.',
    array['find', 'support', 'service', 'services', 'listed', 'checked', 'phone', 'address', 'available', 'help', 'trust', 'directory'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000015', 'support_others', 'supporting', 'am',
    'ሌላን ሰው መደገፍ',
    'እሷን እመኚ እና ሳትፈርዲ አዳምጪ። ምን ማድረግ እንዳለባት አትንገሪዋ። ምን እንደሚያስፈልጋት ጠይቂ እና እንድትመርጥ ፍቀድላት። ተግባራዊ ነገሮችን የጠየቀችህ ከሆነ ብቻ እርዳት። መረጃዋን ግላዊ አድርጊ። አሁን አደጋ ላይ ካለች የአስቸኳይ ጊዜ አማራጮችንና ደህንነቱ የተጠበቀ ቦታ እንድታገኝ እርዳት። ራስህንም ተንከባከብ።',
    array['ወዳጄ', 'ወዳጄን', 'እህቴ', 'ድጋፍ', 'ማዳመጥ', 'ማመን', 'ሳይፈረድ', 'መምረጥ', 'ግላዊ', 'አደጋ', 'መርዳት', 'መደገፍ', 'ጓደኛዬን', 'ልደግፋት'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000016', 'support_others', 'supporting', 'en',
    'Supporting someone else',
    'Believe her and listen without judging. Do not tell her what she must do. Ask what she needs and let her choose. Help with practical things only if she asks. Keep her information private. If she is in immediate danger, help her reach emergency options and a safe place. Look after yourself too.',
    array['friend', 'sister', 'supporting', 'support', 'listen', 'believe', 'judge', 'choose', 'private', 'danger', 'help', 'emergency'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000017', 'safety', 'advice', 'am',
    'በቤት ውስጥ የደህንነት እቅድ',
    'ከከባድ ጊዜ በፊት መውጫዎችን፣ ስልክን፣ ቁልፎችንና ገንዘብን አስቢ። እርዳታ እንደሚያስፈልግሽ የሚያሳውቅ ምልክት ለጎረቤት ወይም ለወዳጅ ንገሪ። ደህንነቱ ሲመች በሚደርስበት ቦታ ቦርሳ አስቀምጪ። የመገናኛ ቦታ ተስማሙ። ሁከት ሊፈጥር የሚችል ሰውን አትጋፈጪ። ደህንነትሽ ከየትኛውም እቅድ በፊት ይመጣል።',
    array['ደህንነት', 'ቤት', 'እቅድ', 'መውጫ', 'ጎረቤት', 'ምልክት', 'ቦርሳ', 'ቁልፍ', 'ሁከት', 'አደጋ', 'መውጣት'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000018', 'safety', 'advice', 'en',
    'A safer plan at home',
    'This is information, not advice. The choice is always yours. Think about exits, a phone, keys, and money before a hard moment if you can. Tell a neighbour or friend a signal that means you need help. Keep a bag somewhere you can reach if it is safe. Agree on a place to meet. Do not confront someone who may become violent. Your safety comes before any plan.',
    array['safety', 'home', 'plan', 'exit', 'exits', 'neighbour', 'signal', 'bag', 'keys', 'violent', 'danger', 'leave'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000019', 'psychosocial', 'finding_help', 'am',
    'እርዳታ ስትጠይቂ ምን ሊፈለግ ይችላል',
    'አገልግሎት ምን እንደተፈጠረ፣ ምን ዓይነት እርዳታ እንደምትፈልጊና እንዴት ሊያገኙሽ እንደሚችሉ ሊጠይቅ ይችላል። እያንዳንዱን ዝርዝር ለምን እንደሚፈልጉ መጠየቅና ለጥያቄ የማይስማማ መሆን ትችያለሽ። መረጃሽን ማን እንደሚያይና ምን ያህል ጊዜ እንደሚያስቀምጡ ጠይቂ። ደህንነቱ ሲመች ጓደኛሽን አስከትለሽ ሂጂ።',
    array['እርዳታ', 'አገልግሎት', 'መጠየቅ', 'መረጃ', 'ዝርዝር', 'ግላዊነት', 'ጥያቄ', 'ስምምነት', 'ጓደኛ', 'ማምጣት'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000020', 'psychosocial', 'finding_help', 'en',
    'What asking for help can involve',
    'A service may ask what happened, what kind of help you want, and how they can reach you. You can ask why they need each detail and say no to a question. Ask who will see your information and how long they keep it. You can take a friend with you if that feels safer.',
    array['asking', 'help', 'service', 'ask', 'questions', 'information', 'details', 'privacy', 'reach', 'friend', 'consent', 'safe'],
    'Starter draft: needs native-speaker and legal review.', null, null, 'draft'
  )
on conflict (id) do nothing;

-- Milestone 4F research expansion. Still draft and unreviewed. Bodies are
-- plain-language summaries, not legal or medical advice, and contain no phone
-- numbers, addresses, organization names or prevalence statistics.

insert into knowledge_entries
  (id, collection, topic_tile, language, title, body, keywords, source, reviewed_by, reviewed_on, status)
values
  (
    'e1000000-0000-4000-8000-000000000021', 'gbv', 'understanding', 'am',
    'የጥቃት ዓይነቶች',
    'ጥቃት ብዙ መልክ ሊኖረው ይችላል። አካላዊ ጥቃት መደበደብ፣ መግፋት ወይም ማቃጠል ሊሆን ይችላል። ወሲባዊ ጥቃት በኃይል ወይም በማስፈራሪያ ወሲብ መጠየቅን ያካትታል። ስሜታዊ ጥቃት ስድብ፣ ማዋረድና ማግለል ነው። ኢኮኖሚያዊ ጥቃት ገንዘብን፣ ሥራን ወይም ሰነድን መቆጣጠር ነው። ዲጂታል ጥቃት በመስመር ላይ ማዋከብ፣ መከታተል ወይም ፎቶ ያለፈቃድ ማሰራጨት ነው። ጥፋቱ በተጎዳችው ሰው ላይ አይደለም።',
    array['ጥቃት', 'ዓይነት', 'አካላዊ', 'ወሲባዊ', 'ስሜታዊ', 'ኢኮኖሚያዊ', 'ዲጂታል', 'መደበደብ', 'ማዋረድ', 'መቆጣጠር', 'ምንድን'],
    'WHO — Violence against women fact sheet; GBV Pocket Guide', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000022', 'gbv', 'understanding', 'en',
    'Forms of violence',
    'Violence can take many forms. Physical violence includes hitting, pushing or burning. Sexual violence includes forced or coerced sex. Emotional violence includes insults, humiliation or isolation. Economic violence includes controlling money, work or documents. Digital violence includes online harassment, stalking or sharing images without consent. It is never the survivor''s fault.',
    array['violence', 'forms', 'physical', 'sexual', 'emotional', 'economic', 'digital', 'hitting', 'humiliation', 'control', 'harassment', 'stalking', 'consent', 'fault', 'counts'],
    'WHO — Violence against women fact sheet; GBV Pocket Guide', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000023', 'gbv', 'understanding', 'am',
    'የጥቃት መንስኤዎችና አደጋ ምክንያቶች',
    'ጥቃት ከአንድ ምክንያት ብቻ አይመጣም። በህብረተሰብ ውስጥ ያለ የጾታ አለመመጣጠን፣ ጠንካራ የጾታ ሚናዎች፣ ድህነት፣ ግጭትና መፈናቀል አደጋን ሊጨምሩ ይችላሉ። በቤት ውስጥ የተመለከተ ጥቃት፣ የገንዘብ ጫናና የመቆጣጠር ባህሪም ሚና አላቸው። እነዚህ ምክንያቶች ጥቃትን ሊያስረዱ ይችላሉ፤ ግን ጥቃትን አያጸድቁም። ጥፋቱ ሁልጊዜ በጥቃት ፈጻሚው ላይ ነው።',
    array['መንስኤ', 'አደጋ', 'አለመመጣጠን', 'ጾታ', 'ድህነት', 'ግጭት', 'መፈናቀል', 'መቆጣጠር', 'ጥፋት'],
    'WHO — Violence against women fact sheet; RESPECT women', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000024', 'gbv', 'understanding', 'en',
    'Causes and risk factors',
    'Violence rarely has one cause. Gender inequality, rigid gender roles, poverty, conflict and displacement can raise risk. Witnessing violence at home and controlling behaviour also play a part. These factors help explain violence; they never excuse it. The person who uses violence is responsible.',
    array['causes', 'risk', 'factors', 'inequality', 'gender', 'roles', 'poverty', 'conflict', 'displacement', 'control', 'responsibility', 'excuse'],
    'WHO — Violence against women fact sheet; RESPECT women', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000025', 'gbv', 'understanding', 'am',
    'የጥቃት ውጤቶች',
    'ጥቃት በአካል፣ በስሜት፣ በጤናና በኢኮኖሚ ላይ ጉዳት ያመጣል። ጉዳት፣ ህመም፣ የእንቅልፍ ችግር፣ ፍርሃት፣ ጭንቀትና መገለል ሊከሰቱ ይችላሉ። አንዳንድ ሰዎች ሥራቸውን፣ ገቢያቸውን ወይም ከሰዎች ጋር ያላቸውን ግንኙነት ያጣሉ። ልጆችም በቤት ውስጥ ጥቃት ሲኖር ተጽዕኖ ሊደርስባቸው ይችላል። ድጋፍ መፈለግ እና ስሜትሽን መናገር መብትሽ ነው።',
    array['ውጤት', 'ጉዳት', 'ጤና', 'ስሜት', 'ጭንቀት', 'ፍርሃት', 'እንቅልፍ', 'ገቢ', 'ሥራ', 'ልጆች', 'ድጋፍ'],
    'WHO — Violence against women fact sheet', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000026', 'gbv', 'understanding', 'en',
    'Consequences of violence',
    'Violence can harm physical health, mental health, safety and income. It can cause injury, pain, sleep problems, fear, anxiety and isolation. Some people lose work, income or contact with friends and family. Children can also be affected when violence happens at home. Support and someone safe to talk to can help.',
    array['consequences', 'health', 'injury', 'pain', 'sleep', 'fear', 'anxiety', 'isolation', 'work', 'income', 'children', 'support'],
    'WHO — Violence against women fact sheet', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000027', 'psychosocial', 'advice', 'am',
    'በሰው ላይ ያተኮረ እንክብካቤ',
    'ለተጎዳች ሴት ድጋፍ ስትሰጥ ደህንነቷ፣ ምስጢራዊነቷ፣ አክብሮቷና ምርጫዋ መጀመሪያ መሆን አለባቸው። ስላጋጠማት ነገር ለመናገር ጫና አታድርግባት። ያለ ፍርድ አዳምጪ። መረጃዋን ለማን እንደምትናገር እና ምን እንደሚፈልጉ አንቺ ብቻ መወሰን አለባት። አስቸኳይ አደጋ ካለ ደህንነቱን ማረጋገጥ ከሁሉም በፊት ይመጣል።',
    array['ድጋፍ', 'ደህንነት', 'ምስጢራዊነት', 'አክብሮት', 'ምርጫ', 'ማዳመጥ', 'ፍርድ', 'መረጃ', 'አደጋ'],
    'GBV Pocket Guide; UNFPA Ethiopia case management guidance', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000028', 'psychosocial', 'advice', 'en',
    'Survivor-centred support',
    'Support starts with the survivor''s safety, privacy, respect and choices. Do not pressure her to talk. Listen without judging. She decides who sees her information and what help she wants. If there is immediate danger, safety comes first.',
    array['survivor', 'centred', 'support', 'safety', 'privacy', 'respect', 'choices', 'listen', 'judging', 'information', 'danger'],
    'GBV Pocket Guide; UNFPA Ethiopia case management guidance', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000029', 'support_others', 'supporting', 'am',
    'የማዳመጥና የድጋፍ አምስት እርምጃዎች',
    'አንድ ሰው ጥቃት ሲናገር በቀላል እርምጃዎች መደገፍ ትችያለሽ። በትኩረት አዳምጪ። ምን እንደሚያስፈልጋት ጠይቂ። የተሰማትን አረጋግጪ እና ጥፋቱ በእሷ ላይ አይደለም በል። ደህንነቷን ለመጨመር የሚቻለውን አብራችሁ አቅዱ። ከዚያ የተረጋገጡ አገልግሎቶችን እንድታገኝ እርዳት። ይህ ምክር አይደለም፤ አማራጮችን መስጠት ነው።',
    array['ማዳመጥ', 'መጠየቅ', 'ማረጋገጥ', 'ደህንነት', 'ድጋፍ', 'አማራጭ', 'ጥቃት', 'እርምጃ'],
    'WHO — LIVES approach', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000030', 'support_others', 'supporting', 'en',
    'Five steps to support someone',
    'You can support someone who discloses violence with five simple steps. Listen closely. Ask what she needs. Validate what she feels and say it is not her fault. Work together on ways to increase safety. Then help her reach listed services. This is not advice; it is a way to offer choices.',
    array['support', 'five', 'steps', 'listen', 'ask', 'needs', 'validate', 'safety', 'services', 'choices', 'fault', 'lives', 'approach'],
    'WHO — LIVES approach', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000031', 'procedures', 'finding_help', 'am',
    'እርዳታ ለማግኘት የሚያዘገዩ ነገሮች',
    'ብዙ ሴቶች እርዳታ ለማግኘት ይቸገራሉ። ፍርሃት፣ መገለል፣ ስለ ስም መጨነቅ፣ ገንዘብ እና ርቀት ሊያዘገዩ ይችላሉ። አገልግሎቶች የሉም ወይም እንዴት እንደሚደረስባቸው አለመታወቅም ችግር ነው። እነዚህ እንቅፋቶች እውነተኛ ናቸው። እርዳታ መጠየቅ ግን የግድ በአንድ ጊዜ መሆን የለበትም። የሚቻልሽን ትንሽ እርምጃ መጀመር ትችያለሽ።',
    array['እርዳታ', 'እንቅፋት', 'ፍርሃት', 'መገለል', 'ገንዘብ', 'ርቀት', 'አገልግሎት', 'መጠየቅ'],
    'GBV Pocket Guide; ACAPS Ethiopia analysis', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000032', 'procedures', 'finding_help', 'en',
    'Barriers to getting help',
    'Many women face barriers to help. Fear, stigma, privacy worries, cost and distance can delay them. Services may be missing or hard to find. These barriers are real. Getting help does not have to happen all at once; small steps are still steps.',
    array['barriers', 'help', 'ask', 'hard', 'difficult', 'fear', 'stigma', 'privacy', 'cost', 'distance', 'services', 'small', 'steps'],
    'GBV Pocket Guide; ACAPS Ethiopia analysis', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000033', 'procedures', 'finding_help', 'am',
    'የኢትዮጵያ የድጋፍ ሥርዓት',
    'በኢትዮጵያ የተለያዩ የድጋፍ አይነቶች ሊኖሩ ይችላሉ። የጤና አገልግሎት፣ የስነ-ልቦና ድጋፍ፣ የሕግ እርዳታ፣ የጥበቃ አገልግሎትና የመጠለያ ድጋፍ ይገኙ ይችላሉ። አገልግሎቶች በየቦታውና በየጊዜው ሊለያዩ ይችላሉ። ስለዚህ ከመሄድሽ በፊት መረጃው መታወቅ አለበት። ድጋፍ ፈልጊ የተረጋገጡ አገልግሎቶችን ያሳያል።',
    array['ኢትዮጵያ', 'ድጋፍ', 'ጤና', 'ስነ-ልቦና', 'ሕግ', 'ጥበቃ', 'መጠለያ', 'አገልግሎት', 'ድጋፍ ፈልጊ'],
    'UNFPA Ethiopia; Ministry of Women and Social Affairs; Ethiopian Network of Women Shelters', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000034', 'procedures', 'finding_help', 'en',
    'Support services in Ethiopia',
    'Ethiopia may have several kinds of support: health care, psychosocial support, legal aid, protection and shelter. Services vary by place and can change. Check before travelling. Find Support shows services only when they have been listed.',
    array['Ethiopia', 'support', 'health', 'psychosocial', 'legal', 'protection', 'shelter', 'services', 'listed', 'find support'],
    'UNFPA Ethiopia; Ministry of Women and Social Affairs; Ethiopian Network of Women Shelters', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000035', 'safety', 'advice', 'am',
    'በቴክኖሎጂ የሚፈጸም ጥቃት',
    'ጥቃት በመስመር ላይም ሊፈጸም ይችላል። ያለማቋረጥ መልእክት መላክ፣ መከታተል፣ ምስል ያለፈቃድ ማሰራጨት ወይም መለያን መውሰድ ሊከሰት ይችላል። የመለያ ቁልፎችን አጠናክሪ፣ የግላዊነት ቅንብሮችን አረጋግጪ እና ማስረጃ በጥንቃቄ አስቀምጪ። ማስረጃ ለመመዝገብ ስትሞክሪ ደህንነትሽን አስቀድሚ። ድጋፍ መጠየቅ ትችያለሽ።',
    array['ቴክኖሎጂ', 'መስመር ላይ', 'መከታተል', 'መልእክት', 'ምስል', 'መለያ', 'ግላዊነት', 'ማስረጃ', 'ደህንነት'],
    'UN Women — technology-facilitated violence; WHO', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000036', 'safety', 'advice', 'en',
    'Technology-facilitated violence',
    'Violence can happen online. It can include constant messages, stalking, sharing images without consent or taking over an account. Strengthen account passwords, check privacy settings and keep evidence carefully. Put your safety first when documenting. You can ask for support.',
    array['technology', 'online', 'online harassment', 'harassment', 'violence', 'messages', 'stalking', 'images', 'consent', 'account', 'passwords', 'privacy', 'evidence', 'safety', 'support'],
    'UN Women — technology-facilitated violence; WHO', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000037', 'gbv', 'understanding', 'am',
    'ልጆችና ጎጂ ልማዶች',
    'ልጆች በቤት ውስጥ ጥቃት ሲኖር ሊጎዱ ይችላሉ። የልጅ ጋብቻ፣ የሴት ልጅ ግርዛትና ሌሎች ጎጂ ልማዶችም ልጆችን ይጎዳሉ። ልጅ አደጋ ላይ ካለ ከልጁ ጋር ደህንነቱን አስቀድም። የሚታመን ቤተሰብ ወይም ባለሙያ እንዲረዳ ፈልጊ። ልጅን ስለ ጉዳቱ እንዲናገር አትጫኒው።',
    array['ልጆች', 'ጎጂ', 'ልማድ', 'የልጅ ጋብቻ', 'ግርዛት', 'ደህንነት', 'ባለሙያ', 'ጉዳት'],
    'UNICEF — violence against children; WHO', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000038', 'gbv', 'understanding', 'en',
    'Children and harmful practices',
    'Children can be harmed when violence happens at home. Child marriage, female genital mutilation and other harmful practices also harm children. If a child is in danger, put safety first and involve a trusted adult or professional. Do not pressure a child to describe what happened.',
    array['children', 'harmful', 'practices', 'child marriage', 'genital mutilation', 'safety', 'trusted adult', 'professional', 'pressure'],
    'UNICEF — violence against children; WHO', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000039', 'gbv', 'understanding', 'am',
    'መከላከልና ማህበረሰብን መለወጥ',
    'ጥቃትን መከላከል የሚቻለው በቤት፣ በትምህርት ቤት፣ በሥራ ቦታና በማህበረሰብ ውስጥ ሲሠራ ነው። የጾታ እኩልነትን ማስተማር፣ ጎጂ ወጎችን መቀየር፣ ሴቶችንና ልጃገረዶችን መደገፍ እና ጥቃትን ሳይታገሱ መቀበልን መቀየር ይረዳል። ወንዶችና ወንድ ልጆችም በመከላከያ ውስጥ ሚና አላቸው። ማህበረሰብ ሲቀየር ጥቃት ይቀንሳል።',
    array['መከላከል', 'ማህበረሰብ', 'ጾታ እኩልነት', 'ትምህርት', 'ጎጂ ወግ', 'ሴቶች', 'ልጃገረዶች', 'ወንዶች', 'መደገፍ'],
    'WHO — RESPECT women; UN Women', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000040', 'gbv', 'understanding', 'en',
    'Prevention and community change',
    'Prevention works across homes, schools, workplaces and communities. Teaching gender equality, changing harmful norms, supporting women and girls, and refusing to accept violence all help. Men and boys also have a role. Change at community level can reduce violence.',
    array['prevention', 'prevent', 'community', 'gender equality', 'schools', 'workplaces', 'harmful norms', 'support', 'girls', 'men', 'boys', 'change'],
    'WHO — RESPECT women; UN Women', null, null, 'draft'
  )
on conflict (id) do nothing;

-- Milestone 4G coverage expansion. Draft and unreviewed. These entries support
-- common questions that previously fell through to the no-match reply.

insert into knowledge_entries
  (id, collection, topic_tile, language, title, body, keywords, source, reviewed_by, reviewed_on, status)
values
  (
    'e1000000-0000-4000-8000-000000000041', 'about', 'advice', 'am',
    'ለሷ ምን ልትረዳሽ ትችላለች',
    'ስለ ጥቃት፣ ደህንነት፣ መብቶች፣ የሪፖርት ምርጫና ድጋፍ ማግኘት ልታስረዳሽ እችላለሁ። በአንድ ጊዜ አንድ ነገር ጠይቂ። አሁን አደጋ ላይ ካለሽ የአስቸኳይ ጊዜ ቁጥሮችን ክፈቺ። ሁሉንም ነገር ዛሬ መወሰን የለብሽም።',
    array['እርዳታ', 'ድጋፍ', 'መረጃ', 'አማራጭ', 'ምክር', 'ጥያቄ', 'አላውቅ', 'ግራ ተጋብቻለሁ', 'መጠየቅ'],
    'Lesua starter guidance — needs review', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000042', 'about', 'advice', 'en',
    'What Lesua can help with',
    'I can help you understand violence, safety, rights, reporting choices and how to find support. Ask about one thing at a time. If you are in immediate danger, open Emergency numbers. You do not have to decide everything today.',
    array['help', 'support', 'information', 'options', 'advice', 'question', 'confused', 'unsure', 'know', 'guidance', 'ask'],
    'Lesua starter guidance — needs review', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000043', 'psychosocial', 'advice', 'am',
    'መቆየት ወይም መሄድ መወሰን',
    'መቆየት ወይም መሄድ የምትወስኚው አንቺ ብቻ ነሽ። አንድ ትክክለኛ መልስ የለም። ደህንነት፣ ገንዘብ፣ ልጆችና ድጋፍ ሁሉም ሊመዝኑ ይችላሉ። ትንሽ እርምጃዎችን ማቀድ እና ከምታምኚው ሰው ጋር መነጋገር ትችያለሽ። ዛሬውኑ መወሰን የለብሽም።',
    array['መሄድ', 'መቆየት', 'ባል', 'አጋር', 'ጋብቻ', 'ግንኙነት', 'መወሰን', 'ውሳኔ', 'ልጆች', 'ገንዘብ', 'ደህንነት', 'እቅድ', 'መተማመን'],
    'WHO — Violence against women fact sheet; GBV Pocket Guide', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000044', 'psychosocial', 'advice', 'en',
    'Deciding whether to stay or leave',
    'Only you can decide whether to stay or leave. There is no single right answer. Safety, money, children and support can all matter. You can plan small steps and talk to someone you trust. You do not have to decide today.',
    array['leave', 'staying', 'husband', 'partner', 'marriage', 'relationship', 'decide', 'decision', 'stay', 'safe', 'plan', 'children', 'money', 'trust'],
    'WHO — Violence against women fact sheet; GBV Pocket Guide', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000045', 'psychosocial', 'advice', 'am',
    'ከጥቃት በኋላ የሚመጡ ስሜቶች',
    'ከጥቃት በኋላ ፍርሃት፣ ሀዘን፣ ቁጣ፣ ውርደትና የእንቅልፍ ችግር መኖሩ የተለመደ ነው። እነዚህ ስሜቶች በአንቺ ላይ የሆነ ችግር እንዳለ አያሳዩም። ጥፋቱ በአንቺ ላይ አይደለም። ከሚታመን ሰው ወይም ባለሙያ ጋር መነጋገር ይረዳል። ደህንነትሽ አደጋ ላይ ካለ የአስቸኳይ ጊዜ ቁጥሮችን ክፈቺ።',
    array['ስሜት', 'ፍርሃት', 'ሀዘን', 'ቁጣ', 'ውርደት', 'እንቅልፍ', 'ጭንቀት', 'ማልቀስ', 'መተናነግ', 'ድጋፍ', 'ደህንነት', 'ብቸኝነት'],
    'WHO — Violence against women fact sheet; GBV Pocket Guide', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000046', 'psychosocial', 'advice', 'en',
    'Strong feelings after violence',
    'Fear, sadness, anger, shame and trouble sleeping are common after violence. These feelings are not a sign that something is wrong with you. They are not your fault. Talking to someone safe or a professional can help. If you feel unsafe, open Emergency numbers.',
    array['feelings', 'fear', 'scared', 'sad', 'sadness', 'angry', 'anger', 'shame', 'sleep', 'insomnia', 'anxiety', 'depressed', 'depression', 'crying', 'cope', 'lonely', 'support', 'safe'],
    'WHO — Violence against women fact sheet; GBV Pocket Guide', null, null, 'draft'
  )
on conflict (id) do nothing;

-- Milestone 5B: read-only synthetic community. No real people, places,
-- workplaces, phone numbers or organizations. Every author is an example
-- member and every post/reply is labelled in the UI as synthetic.

insert into users (id, tg_hash, pseudonym, language, status)
values
  ('f1000000-0000-4000-8000-000000000001', 'demo-hash-01', 'Example member 1', 'am', 'active'),
  ('f1000000-0000-4000-8000-000000000002', 'demo-hash-02', 'Example member 2', 'am', 'active'),
  ('f1000000-0000-4000-8000-000000000003', 'demo-hash-03', 'Example member 3', 'am', 'active'),
  ('f1000000-0000-4000-8000-000000000004', 'demo-hash-04', 'Example member 4', 'am', 'active'),
  ('f1000000-0000-4000-8000-000000000005', 'demo-hash-05', 'Example member 5', 'am', 'active'),
  ('f1000000-0000-4000-8000-000000000006', 'demo-hash-06', 'Example member 6', 'am', 'active')
on conflict (id) do nothing;

insert into posts
  (id, type, author_id, category, body, body_am, body_en, status, contains_danger, created_at)
values
  (
    'f2000000-0000-4000-8000-000000000001', 'experience',
    'f1000000-0000-4000-8000-000000000001', 'experiences',
    'Some days I feel alone, but writing here helps me feel less invisible.',
    'አንዳንድ ቀናት ብቻዬን እንደሆንኩ ይሰማኛል፤ ግን እዚህ መጻፍ ያነሰ የተዘነጋሁ እንድሆን ይረዳኛል።',
    'Some days I feel alone, but writing here helps me feel less invisible.',
    'visible', false, '2026-11-30 09:00:00+00'
  ),
  (
    'f2000000-0000-4000-8000-000000000002', 'experience',
    'f1000000-0000-4000-8000-000000000002', 'experiences',
    'A friend listened without judging me. That small thing helped.',
    'አንድ ጓደኛዬ ሳይፈርድ አዳመጠኝ። ያን ትንሽ ነገር ረዳኝ።',
    'A friend listened without judging me. That small thing helped.',
    'visible', false, '2026-11-30 10:00:00+00'
  ),
  (
    'f2000000-0000-4000-8000-000000000003', 'experience',
    'f1000000-0000-4000-8000-000000000003', 'experiences',
    'I am learning to trust my own feelings again, one small step at a time.',
    'የራሴን ስሜቶች እንደገና መተማመን እየተማርኩ ነው፤ በአንድ ትንሽ እርምጃ።',
    'I am learning to trust my own feelings again, one small step at a time.',
    'visible', false, '2026-11-30 11:00:00+00'
  ),
  (
    'f2000000-0000-4000-8000-000000000004', 'experience',
    'f1000000-0000-4000-8000-000000000004', 'experiences',
    'I used to think everything was my fault. I am slowly unlearning that.',
    'ቀድሞ ሁሉም ነገር የእኔ ጥፋት ነው ብዬ አስብ ነበር። ቀስ በቀስ ያንን እየተውኩ ነው።',
    'I used to think everything was my fault. I am slowly unlearning that.',
    'visible', false, '2026-12-01 09:00:00+00'
  ),
  (
    'f2000000-0000-4000-8000-000000000005', 'experience',
    'f1000000-0000-4000-8000-000000000005', 'experiences',
    'I keep a small notebook of things that help me feel calm.',
    'መረጋጋት እንዲሰማኝ የሚረዱ ትናንሽ ነገሮችን በትንሽ ደብተር አስቀምጣለሁ።',
    'I keep a small notebook of things that help me feel calm.',
    'visible', false, '2026-12-01 10:00:00+00'
  ),
  (
    'f2000000-0000-4000-8000-000000000006', 'experience',
    'f1000000-0000-4000-8000-000000000006', 'experiences',
    'It helped me to know that I do not have to decide everything today.',
    'ሁሉንም ነገር ዛሬ መወሰን እንደሌለብኝ ማወቄ ረዳኝ።',
    'It helped me to know that I do not have to decide everything today.',
    'visible', false, '2026-12-01 11:00:00+00'
  ),
  (
    'f2000000-0000-4000-8000-000000000007', 'question',
    'f1000000-0000-4000-8000-000000000001', 'questions',
    'How do you take care of yourself on difficult days?',
    'በከባድ ቀናት ራስሽን እንዴት ትንከባከቢያለሽ?',
    'How do you take care of yourself on difficult days?',
    'visible', false, '2026-12-01 12:00:00+00'
  ),
  (
    'f2000000-0000-4000-8000-000000000008', 'question',
    'f1000000-0000-4000-8000-000000000002', 'questions',
    'What helps you feel safer when you feel overwhelmed?',
    'በጣም ስትጨነቂ ደህንነት እንዲሰማሽ ምን ይረዳል?',
    'What helps you feel safer when you feel overwhelmed?',
    'visible', false, '2026-12-01 13:00:00+00'
  ),
  (
    'f2000000-0000-4000-8000-000000000009', 'question',
    'f1000000-0000-4000-8000-000000000003', 'questions',
    'How do you talk to a friend when you need support?',
    'ድጋፍ ሲያስፈልግሽ ጓደኛሽን እንዴት ትነጋገሪያለሽ?',
    'How do you talk to a friend when you need support?',
    'visible', false, '2026-12-01 14:00:00+00'
  ),
  (
    'f2000000-0000-4000-8000-000000000010', 'question',
    'f1000000-0000-4000-8000-000000000004', 'questions',
    'What would you tell someone who feels alone?',
    'ብቻዬን ነኝ ለሚል ሰው ምን ትነግሪያለሽ?',
    'What would you tell someone who feels alone?',
    'visible', false, '2026-12-01 15:00:00+00'
  )
on conflict (id) do nothing;

insert into comments (id, post_id, author_id, body, body_am, body_en, status, created_at)
values
  (
    'f3000000-0000-4000-8000-000000000001', 'f2000000-0000-4000-8000-000000000007',
    'f1000000-0000-4000-8000-000000000005',
    'I try to rest and talk to someone I trust.',
    'ለማረፍና ከምታምኑት ሰው ጋር ለመነጋገር እሞክራለሁ።',
    'I try to rest and talk to someone I trust.',
    'visible', '2026-12-01 16:00:00+00'
  ),
  (
    'f3000000-0000-4000-8000-000000000002', 'f2000000-0000-4000-8000-000000000007',
    'f1000000-0000-4000-8000-000000000006',
    'I take one small step and let the rest wait.',
    'አንድ ትንሽ እርምጃ እወስዳለሁ፤ ቀሪውን እንዲጠብቅ እተዋለሁ።',
    'I take one small step and let the rest wait.',
    'visible', '2026-12-01 16:10:00+00'
  ),
  (
    'f3000000-0000-4000-8000-000000000003', 'f2000000-0000-4000-8000-000000000008',
    'f1000000-0000-4000-8000-000000000001',
    'I take a moment to breathe and reach out to a trusted person.',
    'ትንሽ ጊዜ ተነፍሼ ወደምታመንሁት ሰው እቀርባለሁ።',
    'I take a moment to breathe and reach out to a trusted person.',
    'visible', '2026-12-01 17:00:00+00'
  ),
  (
    'f3000000-0000-4000-8000-000000000004', 'f2000000-0000-4000-8000-000000000008',
    'f1000000-0000-4000-8000-000000000003',
    'I write down one thing I can control today.',
    'ዛሬ መቆጣጠር የምችለውን አንድ ነገር እጽፋለሁ።',
    'I write down one thing I can control today.',
    'visible', '2026-12-01 17:10:00+00'
  ),
  (
    'f3000000-0000-4000-8000-000000000005', 'f2000000-0000-4000-8000-000000000009',
    'f1000000-0000-4000-8000-000000000002',
    'I say I need someone to listen, not to fix anything.',
    'አንድ ሰው እንዲያዳምጠኝ እንጂ ምንም እንዲጠግን እንደማልፈልግ እናገራለሁ።',
    'I say I need someone to listen, not to fix anything.',
    'visible', '2026-12-01 18:00:00+00'
  ),
  (
    'f3000000-0000-4000-8000-000000000006', 'f2000000-0000-4000-8000-000000000009',
    'f1000000-0000-4000-8000-000000000004',
    'I choose a quiet moment and ask if they have time.',
    'ጸጥ ያለ ጊዜ መርጬ ጊዜ እንዳላቸው እጠይቃለሁ።',
    'I choose a quiet moment and ask if they have time.',
    'visible', '2026-12-01 18:10:00+00'
  ),
  (
    'f3000000-0000-4000-8000-000000000007', 'f2000000-0000-4000-8000-000000000010',
    'f1000000-0000-4000-8000-000000000005',
    'You are not the only one who feels this way.',
    'እንዲህ የሚሰማቸው አንቺ ብቻ አይደለሽም።',
    'You are not the only one who feels this way.',
    'visible', '2026-12-01 19:00:00+00'
  ),
  (
    'f3000000-0000-4000-8000-000000000008', 'f2000000-0000-4000-8000-000000000010',
    'f1000000-0000-4000-8000-000000000006',
    'You deserve support and kindness.',
    'ድጋፍና ደግነት ይገባሻል።',
    'You deserve support and kindness.',
    'visible', '2026-12-01 19:10:00+00'
  )
on conflict (id) do nothing;

-- Milestone 6A: Binawkew cards, generated from docs/BINAWKEW_SOURCES.md.
-- Removed before shipping: Bogaletch 97% sentence, Kakenya 13-girls phrase,
-- Pelicot team-sentence. No Part A.3/A.4/A.5 or Part D is seeded here.

insert into knowledge_cards
  (id, language, title, body, link_to, status, position, kind, card_text, detail_text,
   motivation_id, content_warning, source_note, review_status, card_label, source_url)
values
  (
    'c1000000-0000-4000-8000-000000000001', 'am', 'ማሚቱ ጋሼ', 'ማሚቱ ጋሼ በጉርምስና ዕድሜዋ በአስቸጋሪ ወሊድ ጉዳት ደርሶባት ከሰው ተገለለች። አዲስ አበባ በሚገኘው የፌስቱላ ሆስፒታል ነፃ ቀዶ ሕክምና አግኝታ እዚያው ቀረች። የቀዶ ሕክምና ባለሙያ ሆነች፤ ዛሬ ከመላው ዓለም የመጡ ሐኪሞችን አሰልጥናለች።',
    null, 'draft', 1, 'story', 'ማሚቱ ጋሼ በጉርምስና ዕድሜዋ በአስቸጋሪ ወሊድ ጉዳት ደርሶባት ከሰው ተገለለች። አዲስ አበባ በሚገኘው የፌስቱላ ሆስፒታል ነፃ ቀዶ ሕክምና አግኝታ እዚያው ቀረች። የቀዶ ሕክምና ባለሙያ ሆነች፤ ዛሬ ከመላው ዓለም የመጡ ሐኪሞችን አሰልጥናለች።', 'ማሚቱ በጉርምስና ዕድሜዋ በአስቸጋሪ ወሊድ ጉዳት ደርሶባት ከአካባቢው ሰዎች ተገለለች። እ.አ.አ 1962 ወደ አዲስ አበባ ፌስቱላ ሆስፒታል ደርሳ ነፃ ቀዶ ሕክምና አግኝታ፣ መጀመሪያ ሌሎች ታካሚዎችን አጽናናች፤ ከዚያም እንደ ሆስፒታል ረዳት ሰለጠነች፤ ቀዶ ሕክምና ባለሙያ ሆነች። ትምህርት ቤት ገብታ አላወቀም። ዛሬ ከመላው ዓለም የመጡ ሐኪሞች በስተት ሰለጥናሉ።',
    'a1000000-0000-4000-8000-000000000007', false, 'ሐምሊን ፌስቱላ ኢትዮጵያ · hamlinfistula.org', 'draft', null, 'https://hamlinfistula.org/'
  ),
  (
    'c1000000-0000-4000-8000-000000000002', 'en', 'Mamitu Gashe', 'After a hard childbirth as a teenager, Mamitu Gashe was injured and shunned. She had free surgery at the Fistula Hospital in Addis Ababa and stayed. She became a surgeon, and today doctors from around the world train with her.',
    null, 'draft', 1, 'story', 'After a hard childbirth as a teenager, Mamitu Gashe was injured and shunned. She had free surgery at the Fistula Hospital in Addis Ababa and stayed. She became a surgeon, and today doctors from around the world train with her.', 'As a teenager, Mamitu was injured in a difficult childbirth and shunned by the people around her. In 1962 she reached the Fistula Hospital in Addis Ababa and had free surgery. She stayed, first comforting other patients, then training as a nurse aide and later as a surgeon. She never went to school. Doctors from around the world now train under her.',
    'a1000000-0000-4000-8000-000000000008', false, 'Hamlin Fistula Ethiopia · hamlinfistula.org', 'draft', null, 'https://hamlinfistula.org/'
  ),
  (
    'c1000000-0000-4000-8000-000000000003', 'am', 'ጥቃት ውርደት ብቻ አይደለም', 'ጥቃት ውርደት ብቻ አይደለም። ገንዘብን፣ እንቅስቃሴን ወይም ከቤተሰብና ከጓደኞች ጋር መገናኘትን መቆጣጠር ሊሆን ይችላል። መሰየም ብዙ ሴቶች በራስሽ ፍጥነት የምትወስዱት የመጀመሪያ እርምጃ ነው።',
    null, 'draft', 2, 'knowledge', 'ጥቃት ውርደት ብቻ አይደለም። ገንዘብን፣ እንቅስቃሴን ወይም ከቤተሰብና ከጓደኞች ጋር መገናኘትን መቆጣጠር ሊሆን ይችላል። መሰየም ብዙ ሴቶች በራስሽ ፍጥነት የምትወስዱት የመጀመሪያ እርምጃ ነው።', 'የጓደኛ ጥቃት ውርደትን፣ ወሲባዊ ግፊትን፣ የአእምሮ ጥቃትንና ቁጥጥር ያካትታል — ለምሳሌ ገንዘብን ሙሉ በሙሉ መቆጣጠር፣ ወይም ከጓደኞችና ከቤተሰብ ጋር መገናኘትን መከልከል። መሰየም ብዙ ጊዜ አስቸጋሪ ነው፤ ብዙ ሴቶች ለረጅም ጊዜ ሰይመው ሊወስዱ ይችላሉ። ነገር ግን የሚጎዳን ሰው ኃላፊነቱን ይይዛል፤ ያ በራስሽ ላይ አይደለም።',
    null, false, 'የዓለም ጤና ድርጅት · who.int', 'draft', null, 'https://www.who.int/news-room/fact-sheets/detail/violence-against-women'
  ),
  (
    'c1000000-0000-4000-8000-000000000004', 'en', 'Violence is not only hitting', 'Violence is not only hitting. It can also be control of money, movement or contact with family and friends. Naming it is a first step many women take at their own pace.',
    null, 'draft', 2, 'knowledge', 'Violence is not only hitting. It can also be control of money, movement or contact with family and friends. Naming it is a first step many women take at their own pace.', 'Intimate partner violence includes physical aggression, sexual coercion, psychological abuse and controlling behaviours — for example keeping total control of money, or preventing someone from seeing friends and family. Naming what is happening can be hard, and many women take a long time to do it. The person who causes it is responsible, not the person it happens to.',
    null, false, 'World Health Organization, Violence against women fact sheet · who.int', 'draft', null, 'https://www.who.int/news-room/fact-sheets/detail/violence-against-women'
  ),
  (
    'c1000000-0000-4000-8000-000000000005', 'am', 'ካኬንያ ንታያ', 'ካኬንያ ንታያ በኬንያ ትምህርት አቋርጣ እንደምትዳር ተስፋ ተደርጎ ያደገች ናት። አባቷ ትምህርቷን እንዲያስቀጥል ጠየቀች፤ በአሜሪካ ኮሌጅ ተማረች። ዛሬ ድርጅቷ በደቡብ ምዕራብ ኬንያ ለሌሎች ሴቶች የትምህርትና የጤና አገልግሎት ይሰጣል።',
    null, 'draft', 3, 'story', 'ካኬንያ ንታያ በኬንያ ትምህርት አቋርጣ እንደምትዳር ተስፋ ተደርጎ ያደገች ናት። አባቷ ትምህርቷን እንዲያስቀጥል ጠየቀች፤ በአሜሪካ ኮሌጅ ተማረች። ዛሬ ድርጅቷ በደቡብ ምዕራብ ኬንያ ለሌሎች ሴቶች የትምህርትና የጤና አገልግሎት ይሰጣል።', 'ካኬንያ በማሳይ መንደር ያደገች ሲሆን ሴቶች ብዙ ጊዜ ትምህርታቸውን አቋርጠው የሚዳሩበት ነበር። ትምህርቷን እንዲቀጥል አባቷን አስፈታች፤ በአሜሪካ ኮሌጅ ተማረች፤ ተመልሳ በገጠር ኬንያ ለሴቶች ትምህርት ቤት ከፈተች። ታሪካውን በ2012 በTED ተናገረች፤ ድርጅቷ ካኬንያስ ድሪም ዛሬ ትምህርትና ጤና ፕሮግራሞችን ይደግፋል።',
    'a1000000-0000-4000-8000-000000000019', false, 'ካኬንያስ ድሪም · kakenyasdream.org', 'draft', null, 'https://www.kakenyasdream.org/'
  ),
  (
    'c1000000-0000-4000-8000-000000000006', 'en', 'Kakenya Ntaiya', 'Kakenya Ntaiya grew up in Kenya expecting to leave school and marry. She asked her father to let her keep studying, and went to college in the United States. Today her organisation runs a school that opens the same door for other girls.',
    null, 'draft', 3, 'story', 'Kakenya Ntaiya grew up in Kenya expecting to leave school and marry. She asked her father to let her keep studying, and went to college in the United States. Today her organisation runs a school that opens the same door for other girls.', 'Kakenya grew up in a Maasai village where girls usually left school to marry. She asked her father to let her keep studying, went to college in the United States, and returned home to start the Kakenya Center for Excellence, a school for girls in rural Kenya. She told her story in a 2012 TED talk, and her organisation, Kakenya''s Dream, now runs education and health programmes for girls in southwestern Kenya.',
    'a1000000-0000-4000-8000-000000000020', false, 'Kakenya''s Dream · kakenyasdream.org', 'draft', null, 'https://www.kakenyasdream.org/'
  ),
  (
    'c1000000-0000-4000-8000-000000000007', 'am', 'የሴቶች መብት — አንቀጽ 35', 'የኢትዮጵያ ሕገ መንግሥት አንቀጽ 35 ሴቶች ከወንዶች ጋር እኩል መብት እንዳላቸው ይገልጻል። አንቀጽ 35(4) መንግሥት ጉዳት የሚያደርሱ የተለመዱ አሠራሮችን እንዲያስወግድ የሴቶችን መብት እንዲያስከብር ይገፋል፤ ሴቶችን የሚጭቅቁ ወይም በሰውነትና በአእምሮ የሚጎዳቸው ሕጎችና አሠራሮች ተከልከላል።',
    null, 'draft', 4, 'rights', 'የኢትዮጵያ ሕገ መንግሥት አንቀጽ 35 ሴቶች ከወንዶች ጋር እኩል መብት እንዳላቸው ይገልጻል። አንቀጽ 35(4) መንግሥት ጉዳት የሚያደርሱ የተለመዱ አሠራሮችን እንዲያስወግድ የሴቶችን መብት እንዲያስከብር ይገፋል፤ ሴቶችን የሚጭቅቁ ወይም በሰውነትና በአእምሮ የሚጎዳቸው ሕጎችና አሠራሮች ተከልከላል።', 'የኢፌዲሪ ሕገ መንግሥት (1995)፣ አንቀጽ 35(1)፦ «ሴቶች፣ በዚህ ሕገ መንግሥት ከተሰጡና ከተጠበቁ መብቶችና ጥበቃዎች ውስጥ ከወንዶች ጋር እኩል መብት አላቸው።» አንቀጽ 35(4)፦ «መንግሥት ሴቶች የጉዳት ተጽዕኖዎችን እንዲያስወግዱ የሴቶችን መብት ለማስከበር ይግባኛል። ሴቶችን የሚጭቅቁ ወይም በሰውነትና በአእምሮ የሚጎዳቸው ሕጎች፣ ወይም ባህሎችና አሠራሮች ተከልከላል።»',
    null, false, 'የኢፌዲሪ ሕገ መንግሥት፣ 1995፣ አንቀጽ 35 · constituteproject.org', 'draft', null, 'https://www.constituteproject.org/constitution/Ethiopia_1994'
  ),
  (
    'c1000000-0000-4000-8000-000000000008', 'en', 'Women''s rights — Article 35', 'Article 35 of Ethiopia''s Constitution gives women equal rights with men. It also directs the State to enforce women''s right to eliminate harmful customs, and prohibits laws, customs and practices that oppress women or harm them in body or mind.',
    null, 'draft', 4, 'rights', 'Article 35 of Ethiopia''s Constitution gives women equal rights with men. It also directs the State to enforce women''s right to eliminate harmful customs, and prohibits laws, customs and practices that oppress women or harm them in body or mind.', 'Constitution of the Federal Democratic Republic of Ethiopia (1995), Article 35(1): "Women shall, in the enjoyment of rights and protections provided for by this Constitution, have equal right with men." Article 35(4): "The State shall enforce the right of women to eliminate the influences of harmful customs. Laws, customs and practices that oppress or cause bodily or mental harm to women are prohibited."',
    null, false, 'FDRE Constitution, 1995, Article 35 · constituteproject.org', 'draft', null, 'https://www.constituteproject.org/constitution/Ethiopia_1994'
  ),
  (
    'c1000000-0000-4000-8000-000000000009', 'am', 'ሌይማ ጎቦዊ', 'ሌይማ ጎቦዊ ልጆቿን በጦርነት ዘመን አሳደገች፤ የጭንቀት ምክር ባለሙያ ሆና ሰለጠነች። የላይቤሪያን ጦርነት ለማቆም የረዳውን የሴቶች እንቅስቃሴ ከመሩት አንዷ ሆነች፤ የ2011 የኖቤል የሰላም ሽልማትንም ተጋርታለች። ዛሬ የሰላም ፋውንደሽኗ ሴቶች በራሳቸው ማህበረሰብ ውስጥ በሰላም ሥራ መሪ እንዲሆኑ ትደግፋለች።',
    null, 'draft', 5, 'story', 'ሌይማ ጎቦዊ ልጆቿን በጦርነት ዘመን አሳደገች፤ የጭንቀት ምክር ባለሙያ ሆና ሰለጠነች። የላይቤሪያን ጦርነት ለማቆም የረዳውን የሴቶች እንቅስቃሴ ከመሩት አንዷ ሆነች፤ የ2011 የኖቤል የሰላም ሽልማትንም ተጋርታለች። ዛሬ የሰላም ፋውንደሽኗ ሴቶች በራሳቸው ማህበረሰብ ውስጥ በሰላም ሥራ መሪ እንዲሆኑ ትደግፋለች።', 'ሌይማ ጎቦዊ ታሪካውን በ2011 በ«ማይቲ ቢ አው ፓወርስ» መጽሐፏ በይፋ ጽፋለች። የጭንቀት ምክር ባለሙያ ሆና ሰለጠነች፤ ክርስቲያናውያንና ሙስሊሞች አብረው የሰላም ፍልልያ የሚያደርጉ የ«ሴቶች በላይቤሪያ ተመሳሳይ ሰላም ተግባር» እንቅስቃሴ በ2002 አዘጋጅተች። እንቅስቃሴው በ2003 የሰላም ስምምነት እንዲፈረም ረድቶታል። የ2011 የኖቤል የሰላም ሽልማት ተጋርታለች፤ የጎቦዊ የሰላም ፋውንደሽን አፍሪካን መሠረተች።',
    'a1000000-0000-4000-8000-000000000015', false, 'ኖቤል ዕለት ገጽ፣ 2011 · nobelprize.org', 'draft', null, 'https://www.nobelprize.org/prizes/peace/2011/gbowee/facts/'
  ),
  (
    'c1000000-0000-4000-8000-00000000000a', 'en', 'Leymah Gbowee', 'Leymah Gbowee raised her children through Liberia''s civil war and trained as a trauma counsellor. She helped lead the women''s movement that helped end the war in 2003, and shared the 2011 Nobel Peace Prize. Today her peace foundation helps women lead change in their own communities.',
    null, 'draft', 5, 'story', 'Leymah Gbowee raised her children through Liberia''s civil war and trained as a trauma counsellor. She helped lead the women''s movement that helped end the war in 2003, and shared the 2011 Nobel Peace Prize. Today her peace foundation helps women lead change in their own communities.', 'Leymah Gbowee wrote openly about her life in her 2011 memoir Mighty Be Our Powers. She trained as a trauma counsellor, and in 2002 organised the Women of Liberia Mass Action for Peace, where Christian and Muslim women together gave a non-violent message of peace. The movement was instrumental in the 2003 peace agreement. She shared the 2011 Nobel Peace Prize and founded the Gbowee Peace Foundation Africa.',
    'a1000000-0000-4000-8000-000000000016', false, 'Nobel Prize Outreach, 2011 · nobelprize.org', 'draft', null, 'https://www.nobelprize.org/prizes/peace/2011/gbowee/facts/'
  ),
  (
    'c1000000-0000-4000-8000-00000000000b', 'am', 'ብዙ ሴቶች ለረጅም ጊዜ ሰይመው ሊወስዱ ይችላሉ', 'አንድ ሰው ቢጎድልሽ ያ ብዙ ጊዜ የምታደርጊው አይደለም። ብዙ ሴቶች ለረጅም ጊዜ ጥቃት ብለው ሰይመው ሊወስዱ ይችላሉ። ይህ ልመና ነው፤ መሰየም የማይችዪ መሆኑም ስለሽ ደካማነት አይደለም።',
    null, 'draft', 6, 'knowledge', 'አንድ ሰው ቢጎድልሽ ያ ብዙ ጊዜ የምታደርጊው አይደለም። ብዙ ሴቶች ለረጅም ጊዜ ጥቃት ብለው ሰይመው ሊወስዱ ይችላሉ። ይህ ልመና ነው፤ መሰየም የማይችዪ መሆኑም ስለሽ ደካማነት አይደለም።', 'ሁሉንም ነገር መከታተል፣ ገንዘብን መቆጣጠር፣ ከጓደኞችና ከቤተሰብ ጋር መገናኘትን መከልከል የቁጥጥር ምልክቶች ናቸው። ሐፍረት፣ በራስ መተማመን ማጣትና ፍርሃት ልመና ምላሾች ናቸው፤ ደካማነት አይደሉም። ለአንድ ሰው መናገር፣ ለማንም አለመናገር ወይም መጠበቅ — መምረጥ የምትችየው በራስሽ ነው።',
    null, false, 'ዩኤን ዊመን፣ 2026 · unwomen.org', 'draft', null, 'https://www.unwomen.org/en/articles/faqs/faqs-the-signs-of-relationship-abuse-and-how-to-help'
  ),
  (
    'c1000000-0000-4000-8000-00000000000c', 'en', 'It is never her fault', 'If someone hurts you, it is never your fault. Many women take a long time to call it violence. That is common, and it is not weakness.',
    null, 'draft', 6, 'knowledge', 'If someone hurts you, it is never your fault. Many women take a long time to call it violence. That is common, and it is not weakness.', 'Keeping track of everything you do, controlling money, or keeping you from friends and family are common controlling behaviours. Shame, self-blame and fear are common responses, and they are not signs of weakness. Telling one person, telling no one, or waiting — she chooses at her own pace.',
    null, false, 'UN Women, 2026, Signs of relationship abuse FAQ · unwomen.org', 'draft', null, 'https://www.unwomen.org/en/articles/faqs/faqs-the-signs-of-relationship-abuse-and-how-to-help'
  ),
  (
    'c1000000-0000-4000-8000-00000000000d', 'am', 'ፈቃድና የራስ ገዥነት', 'ለአንድ ነገር የሰጠሽ ፈቃድ ለሌላው ፈቃድ አይሆንም። ማንኛውም ሰው «አይ» የሚል መብት አለው፤ አሳባም መቀየር ትችያለሽ። ከዚያ በኋላ የምትደርገው ውሳኔ ሁልጊዜ የአንቺ ነው።',
    null, 'draft', 7, 'rights', 'ለአንድ ነገር የሰጠሽ ፈቃድ ለሌላው ፈቃድ አይሆንም። ማንኛውም ሰው «አይ» የሚል መብት አለው፤ አሳባም መቀየር ትችያለሽ። ከዚያ በኋላ የምትደርገው ውሳኔ ሁልጊዜ የአንቺ ነው።', 'ዩኤን ዊመን ወሲባዊ ጥቃትን «ያለ ፈቃድ የሚደረግ ግፊት» ብሎ ይገልጻል። ለአንድ ነገር የሰጠሽ ፈቃድ ለተለዩ ነገሮች ወይም ለበለጠ አይሆንም። የፈቃድ መብትን ማክበር ማለትም የምትደርገውን ውሳኔ ራስሽ እንደምትመሪዪ ማወቅ ነው።',
    null, false, 'ዩኤን ዊመን፣ 2025 · unwomen.org', 'draft', null, 'https://www.unwomen.org/en/articles/faqs/faqs-types-of-violence-against-women-and-girls'
  ),
  (
    'c1000000-0000-4000-8000-00000000000e', 'en', 'Consent and personal boundaries', 'Consent for one moment is not consent for the next. Every person has the right to say no, and to change her mind. What happens next is always her decision.',
    null, 'draft', 7, 'rights', 'Consent for one moment is not consent for the next. Every person has the right to say no, and to change her mind. What happens next is always her decision.', 'The UN Women overview of violence describes sexual violence as acts imposed on someone without her consent. Consent for one act does not mean consent for other acts or for more. Respecting the right to consent also means the people around her let her drive her own decisions.',
    null, false, 'UN Women, 2025, Types of violence FAQ · unwomen.org', 'draft', null, 'https://www.unwomen.org/en/articles/faqs/faqs-types-of-violence-against-women-and-girls'
  ),
  (
    'c1000000-0000-4000-8000-00000000000f', 'am', 'ድጋፍ ከመረጃና ከአንድ ሰው ጋር ሊጀምር ይችላል', 'ድጋፍ ከመረጃና ከአንድ የምታምኚው ሰው ጋር ሊጀምር ይችላል። የጤና እንክብካቤ፣ የሕግ ድጋፍና ደህንነት ቦታ ያሉ አገልግሎቶች አሉ። ከዚያ በኋላ የምትወስኚው እርምጃ ሁልጊዜ የአንቺ ነው።',
    null, 'draft', 8, 'knowledge', 'ድጋፍ ከመረጃና ከአንድ የምታምኚው ሰው ጋር ሊጀምር ይችላል። የጤና እንክብካቤ፣ የሕግ ድጋፍና ደህንነት ቦታ ያሉ አገልግሎቶች አሉ። ከዚያ በኋላ የምትወስኚው እርምጃ ሁልጊዜ የአንቺ ነው።', 'ዩኤን ዊመን የሚያምኚበትን ጓደኛ፣ ቤተሰብ ወይም አጅል ቤተሰብ ማካፈል እንደ ድጋፍ መጀመሪያ ይጠቁማል። ድጋፍ ብዙ ጊዜ በአራት መልክ ይመጣል፦ ደህንነት ቦታ፣ የሕግ ድጋፍ፣ የጤና እንክብካቤና ስሜታዊ ድጋፍ። ለአንድ ሰው መናገር፣ ለማንም አለመናገር ወይም መጠበቅ ሁሉ የሚቻል ምርጫ ነው።',
    null, false, 'ዩኤንኤፍፔኤ · unfpa.org', 'draft', null, 'https://www.unfpa.org/gender-based-violence'
  ),
  (
    'c1000000-0000-4000-8000-000000000010', 'en', 'Support can start with information and one trusted person', 'Support can start with information and one trusted person. There are services for health care, legal support and a safer place. What comes next — and when — is always her decision.',
    null, 'draft', 8, 'knowledge', 'Support can start with information and one trusted person. There are services for health care, legal support and a safer place. What comes next — and when — is always her decision.', 'UN Women suggests sharing concerns with a trusted friend, family member or neighbour as one way support can begin. Help often comes in four forms: a safer place, legal support, health care and emotional support. Telling someone, telling no one, or waiting are all valid choices, made at her own pace.',
    null, false, 'UNFPA, Gender-based violence · unfpa.org', 'draft', null, 'https://www.unfpa.org/gender-based-violence'
  ),
  (
    'a1000000-0000-4000-8000-000000000007', 'am', 'ማበረታቻ 4', 'ሕልምሽ አሁንም የአንቺ ነው።',
    null, 'draft', 4, 'motivation', 'ሕልምሽ አሁንም የአንቺ ነው።', null,
    null, false, null, 'draft', null, null
  ),
  (
    'a1000000-0000-4000-8000-000000000008', 'en', 'Note 4', 'Your dreams still belong to you.',
    null, 'draft', 4, 'motivation', 'Your dreams still belong to you.', null,
    null, false, null, 'draft', null, null
  ),
  (
    'a1000000-0000-4000-8000-000000000015', 'am', 'ማበረታቻ 8', 'ሌሎች ሴቶች በራሳቸው መንገድና ፍጥነት መንገዳቸውን አግኝተዋል።',
    null, 'draft', 8, 'motivation', 'ሌሎች ሴቶች በራሳቸው መንገድና ፍጥነት መንገዳቸውን አግኝተዋል።', null,
    null, false, null, 'draft', null, null
  ),
  (
    'a1000000-0000-4000-8000-000000000016', 'en', 'Note 8', 'Other women have found their way, each in her own way and at her own pace.',
    null, 'draft', 8, 'motivation', 'Other women have found their way, each in her own way and at her own pace.', null,
    null, false, null, 'draft', null, null
  ),
  (
    'a1000000-0000-4000-8000-000000000019', 'am', 'ማበረታቻ 10', 'መንገድሽ የራስሽ ነው። የምትሆኚውን የምትወስኚው አንቺ ነሽ።',
    null, 'draft', 10, 'motivation', 'መንገድሽ የራስሽ ነው። የምትሆኚውን የምትወስኚው አንቺ ነሽ።', null,
    null, false, null, 'draft', null, null
  ),
  (
    'a1000000-0000-4000-8000-000000000020', 'en', 'Note 10', 'Your path is yours. Whatever you become, you decide.',
    null, 'draft', 10, 'motivation', 'Your path is yours. Whatever you become, you decide.', null,
    null, false, null, 'draft', null, null
  )
on conflict (id) do nothing;
insert into knowledge_entries
  (id, collection, topic_tile, language, title, body, keywords, source, reviewed_by, reviewed_on, status)
values
  (
    'e1000000-0000-4000-8000-000000000047', 'gbv', 'understanding', 'en', 'What is gender-based violence?',
    'Gender-based violence (GBV) is harm directed at someone because of their gender or the power imbalance around it. It includes physical, sexual, emotional and economic abuse, and harmful practices such as child marriage, FGM and marriage by abduction. Intimate partner violence is the most common form. It often includes control (limiting money, movement or contact with family), not only hitting. Many women don''t call it abuse for a long time. Gisèle Pelicot said it took her a long time to use the word rape. This is normal. Cards must never imply she "should have known."', array['gbv', 'gender-based violence', 'violence', 'abuse', 'physical', 'sexual', 'emotional', 'economic', 'harmful practices', 'child marriage', 'fgm', 'intimate partner violence', 'control'],
    'Binawkew definitions and responses', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000048', 'gbv', 'understanding', 'am', 'ጾታን መሠረት ያደረገ ጥቃት ምንድነው?',
    'ጾታን መሠረት ያደረገ ጥቃት ማለት አንድን ሰው በጾታው ምክንያት ወይም በኃይል አለመመጣጠን የሚደርስበት ጉዳት ነው። አካላዊ፣ ወሲባዊ፣ ስሜታዊና ኢኮኖሚያዊ በደልን፣ እንዲሁም እንደ ሕፃናት ጋብቻ፣ ግርዛትና በጠለፋ ጋብቻ ያሉ ጎጂ ልማዶችን ያካትታል። በቅርብ አጋር የሚፈጸም ጥቃት በጣም የተለመደው ዓይነት ነው። ብዙ ጊዜ መምታት ብቻ ሳይሆን መቆጣጠርንም ይጨምራል፤ ለምሳሌ ገንዘብን፣ እንቅስቃሴን ወይም ከቤተሰብ ጋር ግንኙነትን መገደብ። ብዙ ሴቶች ለረጅም ጊዜ ድርጊቱን በደል ብለው አይጠሩትም። ዢዜል ፔሊኮ «አስገድዶ መድፈር» የሚለውን ቃል ለመጠቀም ረጅም ጊዜ እንደወሰደባት ተናግራለች። ይህ የተለመደ ነው። ካርዶች «ማወቅ ነበረባት» የሚል ትርጉም በፍጹም ሊያስተላልፉ አይገባም።', array['ጾታዊ ጥቃት', 'ጥቃት', 'በደል', 'አካላዊ', 'ወሲባዊ', 'ስሜታዊ', 'ኢኮኖሚያዊ', 'ጎጂ ልማድ', 'የልጅ ጋብቻ', 'ግርዛት', 'የቅርብ አጋር ጥቃት', 'መቆጣጠር'],
    'Binawkew definitions and responses', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000049', 'gbv', 'understanding', 'en', 'What to know about responses',
    'Shame, self-blame, fear, love for the abuser and economic dependence are common. They explain why staying or staying silent can be hard. They are not signs of weakness. There is no single right response. Reporting, leaving, staying, telling one person or telling no one are all personal decisions. Safety planning matters most when someone is leaving or has just left. Good listening means believing her, not blaming her, and not pushing her toward a decision. Help usually comes in four forms: safety (a safe place or shelter), legal support, health care (including after sexual violence, ideally as early as possible), and emotional support.', array['shame', 'self-blame', 'fear', 'dependence', 'reporting', 'leaving', 'staying', 'safety planning', 'listening', 'support', 'health care', 'legal support'],
    'Binawkew definitions and responses', null, null, 'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000050', 'gbv', 'understanding', 'am', 'ስለ ምላሾች ማወቅ ያለብን',
    'ሐፍረት፣ ራስን መውቀስ፣ ፍርሃት፣ ለአጥቂው ፍቅር እና በኢኮኖሚ መመካት የተለመዱ ናቸው። መቆየትም ሆነ ዝም ማለት አስቸጋሪ የሚሆንበትን ምክንያት ያብራራሉ እንጂ የድክመት ምልክት አይደሉም። አንድ ትክክለኛ ምላሽ የለም። ማመልከት፣ መውጣት፣ መቆየት፣ ለአንድ ሰው መናገር ወይም ለማንም አለመናገር ሁሉም የግል ውሳኔዎች ናቸው። የደኅንነት እቅድ በይበልጥ የሚያስፈልገው ሰው ሲወጣ ወይም በቅርቡ ሲወጣ ነው። ጥሩ አድማጭነት ማለት ማመን፣ አለመውቀስ እና ወደ ውሳኔ አለመግፋት ነው። እርዳታ ብዙውን ጊዜ በአራት መልክ ይመጣል፦ ደኅንነት (አስተማማኝ ቦታ ወይም መጠለያ)፣ የሕግ ድጋፍ፣ የጤና እንክብካቤ (ከወሲባዊ ጥቃት በኋላ ቶሎ ቢሆን ይመረጣል) እና ስሜታዊ ድጋፍ።', array['ሐፍረት', 'ራስን መውቀስ', 'ፍርሃት', 'ጥገኝነት', 'ሪፖርት', 'መውጣት', 'መቆየት', 'የደህንነት እቅድ', 'ማዳመጥ', 'ድጋፍ', 'የጤና እንክብካቤ', 'የሕግ ድጋፍ'],
    'Binawkew definitions and responses', null, null, 'draft'
  )
on conflict (id) do nothing;


-- Milestone 6B-1: twelve synthetic Her Opportunities listings.
-- All sample, all approved, no real employers, vacancies, grants, URLs or phones.
-- One listing is already expired so the API can prove it never shows.
insert into opportunities
  (id, category, title, organization, partner_id, description, employment_type,
   location, region, remote_status, experience_level, education_required, skills,
   eligibility, cost, compensation, deadline, apply_url, source, employer_type,
   charges_fee, requires_travel, verified_on, verified_how, is_sample, created_by,
   approved_by, approved_on, status, title_am, title_en, organization_am,
   organization_en, description_am, description_en, eligibility_am, eligibility_en,
   cost_am, cost_en, location_am, location_en)
values
  (
    'c1000000-0000-4000-8000-000000000001', 'job',
    'Sample Office Assistant', 'Sample Organization', null,
    'A sample full-time role helping with filing, scheduling and simple office tasks. This is demo data, not a real vacancy.', 'full_time', 'Sample Town', null,
    'on_site', 'entry', 'secondary',
    array['organising', 'communication'],
    'No experience needed. Basic reading and writing.', 'Free', null,
    current_date + 30, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የቢሮ ረዳት', 'Sample Office Assistant', 'የናሙና ድርጅት', 'Sample Organization',
    'ሰነዶችን በማስቀመጥ፣ መርሃ ግብርን በማዘጋጀትና ቀላል የቢሮ ሥራዎችን በመርዳት የሚረዳ የናሙና የሙሉ ጊዜ ሚና። ይህ የናሙና መረጃ ነው፣ እውነተኛ የሥራ ቦታ አይደለም።', 'A sample full-time role helping with filing, scheduling and simple office tasks. This is demo data, not a real vacancy.', 'ልምድ አያስፈልግም። መሠረታዊ ንባብና ጽሕፈት።', 'No experience needed. Basic reading and writing.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000002', 'job',
    'Sample Shop Assistant', 'Sample Organization', null,
    'A sample part-time role serving customers and arranging shelves. This is demo data, not a real vacancy.', 'part_time', 'Sample Town', null,
    'on_site', 'none', 'none',
    array['customer care', 'teamwork'],
    'No previous experience needed. No degree required.', 'Free', null,
    current_date + 20, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የሱቅ ረዳት', 'Sample Shop Assistant', 'የናሙና ድርጅት', 'Sample Organization',
    'ደንበኞችን በማገልገልና መደርደሪያዎችን በማዘጋጀት የሚረዳ የናሙና የትርፍ ጊዜ ሚና። ይህ የናሙና መረጃ ነው፣ እውነተኛ የሥራ ቦታ አይደለም።', 'A sample part-time role serving customers and arranging shelves. This is demo data, not a real vacancy.', 'ቀድሞ ልምድ አያስፈልግም። ዲግሪ አያስፈልግም።', 'No previous experience needed. No degree required.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000003', 'job',
    'Sample Data Entry Clerk', 'Sample Organization', null,
    'A sample remote role entering simple records with flexible hours. This is demo data, not a real vacancy.', 'flexible', 'Sample Town', null,
    'remote', 'entry', 'secondary',
    array['attention to detail', 'basic computer use'],
    'Basic reading and writing. No degree required.', 'Free', null,
    current_date + 5, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የመረጃ ማስገቢያ ሠራተኛ', 'Sample Data Entry Clerk', 'የናሙና ድርጅት', 'Sample Organization',
    'ቀላል መዝገቦችን በማስገባት የሚረዳ፣ ተለዋዋጭ ሰዓት ያለው የናሙና የርቀት ሚና። ይህ የናሙና መረጃ ነው፣ እውነተኛ የሥራ ቦታ አይደለም።', 'A sample remote role entering simple records with flexible hours. This is demo data, not a real vacancy.', 'መሠረታዊ ንባብና ጽሕፈት። ዲግሪ አያስፈልግም።', 'Basic reading and writing. No degree required.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000004', 'job',
    'Sample Trainee Technician', 'Sample Organization', null,
    'A sample internship learning basic repair and maintenance with a supervisor. This is demo data, not a real vacancy.', 'internship', 'Sample Town', null,
    'on_site', 'none', 'secondary',
    array['practical repair', 'safety'],
    'Willing to learn. No previous experience needed.', 'Free', null,
    current_date + 45, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና ተለማማጅ ቴክኒሻን', 'Sample Trainee Technician', 'የናሙና ድርጅት', 'Sample Organization',
    'ከተቆጣጣሪ ጋር መሠረታዊ ጥገናና አገልግሎትን የሚማሩበት የናሙና ልምምድ። ይህ የናሙና መረጃ ነው፣ እውነተኛ የሥራ ቦታ አይደለም።', 'A sample internship learning basic repair and maintenance with a supervisor. This is demo data, not a real vacancy.', 'መማር ፈቃደኛ መሆን። ቀድሞ ልምድ አያስፈልግም።', 'Willing to learn. No previous experience needed.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000005', 'job',
    'Sample Tailoring Apprentice', 'Sample Organization', null,
    'A sample apprenticeship learning sewing and finishing with an experienced tailor. This is demo data, not a real vacancy.', 'apprenticeship', 'Sample Town', null,
    'on_site', 'none', 'none',
    array['sewing', 'measuring'],
    'No degree required. Willing to learn.', 'Free', null,
    current_date + 60, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የልብስ ስፌት ተለማማጅ', 'Sample Tailoring Apprentice', 'የናሙና ድርጅት', 'Sample Organization',
    'ከልምድ ካለው ልብስ ስፌት ባለሙያ ጋር ስፌትና ማጠናቀቅን የሚማሩበት የናሙና ተለማማጅነት። ይህ የናሙና መረጃ ነው፣ እውነተኛ የሥራ ቦታ አይደለም።', 'A sample apprenticeship learning sewing and finishing with an experienced tailor. This is demo data, not a real vacancy.', 'ዲግሪ አያስፈልግም። መማር ፈቃደኛ መሆን።', 'No degree required. Willing to learn.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000006', 'job',
    'Sample Receptionist', 'Sample Organization', null,
    'A sample reception role welcoming visitors and keeping appointments. This is demo data, not a real vacancy.', 'full_time', 'Sample Town', null,
    'on_site', 'entry', 'diploma',
    array['welcoming guests', 'organising'],
    'A diploma and a welcoming manner.', 'Free', null,
    current_date - 10, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና እንግዳ ተቀባይ', 'Sample Receptionist', 'የናሙና ድርጅት', 'Sample Organization',
    'ጎብኚዎችን በመቀበልና ቀጠሮዎችን በማዘጋጀት የሚረዳ የናሙና የእንግዳ ተቀባይ ሚና። ይህ የናሙና መረጃ ነው፣ እውነተኛ የሥራ ቦታ አይደለም።', 'A sample reception role welcoming visitors and keeping appointments. This is demo data, not a real vacancy.', 'ዲፕሎማና ተቀባይ ባህሪ።', 'A diploma and a welcoming manner.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000007', 'education',
    'Sample Girls'' Scholarship', 'Sample Organization', null,
    'A sample scholarship for girls finishing secondary school. This is demo data, not a real scholarship.', null, 'Sample Town', null,
    'on_site', 'none', 'secondary',
    array['study', 'application writing'],
    'Girls finishing secondary school. Sample criteria only.', 'Free', null,
    current_date + 40, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የልጃገረዶች ስኮላርሺፕ', 'Sample Girls'' Scholarship', 'የናሙና ድርጅት', 'Sample Organization',
    'ሁለተኛ ደረጃ ትምህርትን ለሚጨርሱ ልጃገረዶች የናሙና ስኮላርሺፕ። ይህ የናሙና መረጃ ነው፣ እውነተኛ ስኮላርሺፕ አይደለም።', 'A sample scholarship for girls finishing secondary school. This is demo data, not a real scholarship.', 'ሁለተኛ ደረጃ ትምህርትን የሚጨርሱ ልጃገረዶች። የናሙና መስፈርት ብቻ።', 'Girls finishing secondary school. Sample criteria only.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000008', 'education',
    'Sample Online Certificate Program', 'Sample Organization', null,
    'A sample self-paced certificate for building digital skills. This is demo data, not a real programme.', null, 'Sample Town', null,
    'remote', 'mid', 'secondary',
    array['self-study', 'digital skills'],
    'Basic computer access. Sample criteria only.', 'Free', null,
    current_date + 25, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የመስመር ላይ ምስክር ወረቀት ፕሮግራም', 'Sample Online Certificate Program', 'የናሙና ድርጅት', 'Sample Organization',
    'የዲጂታል ክህሎትን ለመገንባት በራስ ፍጥነት የሚሰጥ የናሙና ምስክር ወረቀት። ይህ የናሙና መረጃ ነው፣ እውነተኛ ፕሮግራም አይደለም።', 'A sample self-paced certificate for building digital skills. This is demo data, not a real programme.', 'መሠረታዊ የኮምፒውተር ተደራሽነት። የናሙና መስፈርት ብቻ።', 'Basic computer access. Sample criteria only.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000009', 'training',
    'Sample Digital Skills Course', 'Sample Organization', null,
    'A sample short course on computer basics and staying safe online. This is demo data, not a real course.', null, 'Sample Town', null,
    'on_site', 'none', 'none',
    array['computer basics', 'internet safety'],
    'No degree required. Sample criteria only.', 'A small materials fee', null,
    current_date + 15, '', 'Sample data', 'other', true, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የዲጂታል ክህሎት ኮርስ', 'Sample Digital Skills Course', 'የናሙና ድርጅት', 'Sample Organization',
    'ስለ ኮምፒውተር መሠረታዊ ነገሮችና በመስመር ላይ ደኅንነት የናሙና አጭር ኮርስ። ይህ የናሙና መረጃ ነው፣ እውነተኛ ኮርስ አይደለም።', 'A sample short course on computer basics and staying safe online. This is demo data, not a real course.', 'ዲግሪ አያስፈልግም። የናሙና መስፈርት ብቻ።', 'No degree required. Sample criteria only.',
    'ትንሽ የቁሳቁስ ክፍያ', 'A small materials fee', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000010', 'training',
    'Sample Financial Literacy Workshop', 'Sample Organization', null,
    'A sample workshop on budgeting and saving in daily life. This is demo data, not a real workshop.', null, 'Sample Town', null,
    'hybrid', 'none', 'none',
    array['budgeting', 'saving'],
    'Open to all. No degree required.', 'Free', null,
    current_date + 35, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የፋይናንስ እውቀት ወርክሾፕ', 'Sample Financial Literacy Workshop', 'የናሙና ድርጅት', 'Sample Organization',
    'በዕለት ተዕለት ሕይወት ስለ በጀትና ቁጠባ የናሙና ወርክሾፕ። ይህ የናሙና መረጃ ነው፣ እውነተኛ ወርክሾፕ አይደለም።', 'A sample workshop on budgeting and saving in daily life. This is demo data, not a real workshop.', 'ለሁሉም ክፍት ነው። ዲግሪ አያስፈልግም።', 'Open to all. No degree required.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000011', 'entrepreneurship',
    'Sample Women''s Business Program', 'Sample Organization', null,
    'A sample program on planning a small business. This demo does not promise a loan, grant or service.', null, 'Sample Town', null,
    'on_site', 'entry', 'none',
    array['business planning', 'record keeping'],
    'Women with a small business idea. No degree required.', 'Free', null,
    current_date + 50, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የሴቶች የንግድ ፕሮግራም', 'Sample Women''s Business Program', 'የናሙና ድርጅት', 'Sample Organization',
    'ትንሽ ንግድን ስለ ማቀድ የናሙና ፕሮግራም። ይህ ማሳያ ብድር፣ ስጦታ ወይም አገልግሎት አያስተማምንም።', 'A sample program on planning a small business. This demo does not promise a loan, grant or service.', 'ትንሽ የንግድ ሐሳብ ያላቸው ሴቶች። ዲግሪ አያስፈልግም።', 'Women with a small business idea. No degree required.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  ),
  (
    'c1000000-0000-4000-8000-000000000012', 'entrepreneurship',
    'Sample Savings Group Guide', 'Sample Organization', null,
    'A sample guide to how community savings groups work. This demo does not promise a loan, grant or service.', null, 'Sample Town', null,
    'on_site', 'none', 'none',
    array['saving', 'group records'],
    'Open to all. No degree required.', 'Free', null,
    current_date + 30, '', 'Sample data', 'other', false, false,
    null, null, true, 'demo-seed', 'demo-seed', current_date, 'approved',
    'የናሙና የቁጠባ ቡድን መመሪያ', 'Sample Savings Group Guide', 'የናሙና ድርጅት', 'Sample Organization',
    'የማኅበረሰብ የቁጠባ ቡድኖች እንዴት እንደሚሠሩ የናሙና መመሪያ። ይህ ማሳያ ብድር፣ ስጦታ ወይም አገልግሎት አያስተማምንም።', 'A sample guide to how community savings groups work. This demo does not promise a loan, grant or service.', 'ለሁሉም ክፍት ነው። ዲግሪ አያስፈልግም።', 'Open to all. No degree required.',
    'ነፃ', 'Free', 'የናሙና ከተማ', 'Sample Town'
  )
on conflict (id) do nothing;

-- The six hackathon ecosystem partners. Relationship is 'none'; no logos.
-- They are never referenced by any listing and never shown in the app.
insert into partner_organizations
  (id, name, org_type, website, is_hackathon_partner, relationship_with_leswa,
   commitment_confirmed_on, commitment_notes)
values
  ('d1000000-0000-4000-8000-000000000001', 'Ministry of Labour & Skills', 'ministry', null, true, 'none', null, null),
  ('d1000000-0000-4000-8000-000000000002', 'MiNT', 'other', null, true, 'none', null, null),
  ('d1000000-0000-4000-8000-000000000003', 'Enat Bank S.C.', 'bank', null, true, 'none', null, null),
  ('d1000000-0000-4000-8000-000000000004', 'ALX Ethiopia', 'training_provider', null, true, 'none', null, null),
  ('d1000000-0000-4000-8000-000000000005', 'UN Women', 'un_agency', null, true, 'none', null, null),
  ('d1000000-0000-4000-8000-000000000006', 'GIZ', 'donor_agency', null, true, 'none', null, null)
on conflict (id) do nothing;

-- Milestone 6B-2: one synthetic pending submission for the admin review queue.
-- No account is involved; submitted_by is deliberately null.
insert into opportunity_submissions
  (id, submitted_by, category, title, organization, description, apply_url,
   deadline, location, extra_info, status, language)
values
  ('f1000000-0000-4000-8000-000000000001', null, 'job',
   'Sample Community Role', 'Sample Organization',
   'A synthetic pending submission for the demo review queue. It is not a real vacancy.',
   'https://example.invalid/sample-community-role',
   current_date + 20, 'Sample Town',
   'Demo submission only. No real employer or contact.', 'pending', 'en')
on conflict (id) do nothing;
