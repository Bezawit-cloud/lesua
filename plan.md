# LESWA: Master Plan and Execution Guide
**BRUH-Enat Women's Tech Innovation Hackathon 2026 | Track 01: Reporting GBV & Accessing Support**

Written Sunday, Nov 29, 2026. Sprint: Sat Dec 5 (Capstone ALX Tech Hub, Lideta). Grand Pitch: Sat Dec 12.

**Revision 2:** identity-separated reporting wording, a `referrals` table (one row per destination), a pathway-map task (A9), a one-page threat model (B6b), and an effort split.

**Revision 3:** the community is now a trust ladder (read, react, comment, post) with a danger-post hold, and Her Opportunities has partner-submitted, verified listings with fraud safeguards. See A10, F5, F7.

**Revision 4:** a new F0 "First 30 seconds" section: if the app doesn't feel safe and secure at first sight, she never opens the rest. It covers the first screen, the bot's name and description, permissions, tone, and a trust test.

**Revision 5:** Her Opportunities is now an economic-empowerment section (job board, education, training, entrepreneurship, Share an Opportunity with a review queue, saved list) with an honest partner-ecosystem table; voice is visible in Ask Leswa, reporting and knowledge screens (B2b); Amharic is the default language everywhere. A matching set of Google Stitch prompts is in `LESWA_STITCH_PROMPTS.md`.

**Revision 7:** private entry is her choice. The first-run step has three options (set up now, ask me later, no thanks), a gentle reminder banner with strict limits, and a setup option that stays in Profile for whenever she wants it. See B6c.

**Revision 6:** cover mode (B6c). If someone else opens Leswa on her phone, it shows an ordinary jobs-and-learning app, and the GBV features appear only after she unlocks them. Also adds the Telegram "front door" and an honest list of limits.

**Revision 10:** the demo narrows to what the team can test: one pathway (the support request; the incident report is roadmap), a read-only synthetic community, one static Binawkew card and a USSD-style simulator (F10). Adds withdraw with a five-attempt lockout, per-referral encrypted payloads, day-precision dates with a sequence number, and a welcome-and-tone rule (A1, F0). The private-entry reminder banner is removed; the three first-run choices stay, and Revision 7's banner is superseded.

How to use this file: work top to bottom. Part A is the "why", Part B is the build spec, Part C is the calendar, Part D is the pitch. Tick the boxes as you go. Anything in `[BRACKETS]` is something only your team can fill in.

---

# PART A: STRATEGY

## A1. One-sentence product
> **Leswa** is a place designed to help a woman feel safe enough to speak up: she can start without saying a word, understand her options in her own language by voice or text, find a verified service, and, when she is ready, ask for help or report and move forward, with safety built into every screen.

**Tagline:** *Here for her, at her pace.*

Use "designed to feel safe" rather than "is safe" (see A7): the promise is the care in the design, not a guarantee.

**The rule behind everything:** if Leswa doesn't *feel* safe and secure in the first 30 seconds, she will never see any of the other features. So the first screen is a feature in its own right (see F0).

**The tone rule:** every girl who opens Leswa should feel at home, not processed. The first screen and home greet her warmly in Amharic, like a sister or a friend rather than an institution, in calm and familiar colours with gentle illustrations. Simple words, no blame, no "you must". The first thing she sees is welcome, not a form or a warning. Nothing is asked of her, and she is never rushed. This is a design goal: say "designed to feel safe", never "is safe" (A7).

## A2. The problem (what your research proved)
Use these facts, with their limits, in the pitch.

| Fact | Source | Careful wording |
|---|---|---|
| 24% of women 15-49 have experienced physical violence, 8% sexual violence, and 58% of those who experienced either neither sought help nor told anyone | EDHS 2024-25, as quoted on the hackathon page | Quote as "according to EDHS 2024-25" |
| 79% of surveyed survivors first approached informal sources (family, neighbours, elders, religious leaders, friends) and some were pressured to tolerate abuse or reconcile | Melesse (2025), Addis Ababa | 33 survivors who had navigated the justice system. Not a national statistic. |
| Survivors were sent between offices, blamed, or got no information on where else to go | Melesse (2025) | Say "some survivors reported" |
| Barriers include lack of information, fear, stigma, and weak referral connections between services | Admassu et al. (2024), Arbaminch | Qualitative, one location |
| Only 21% of 3,800+ health centres equipped for GBV services (end 2023); the 72-hour window after sexual assault matters; services concentrated in major towns; some regions have no safe house | ACAPS (July 2025) | Secondary data review; mixed years |

**Your insight:** the gap isn't only "women don't report". It is the journey between wanting help and receiving it. Reporting alone doesn't solve that. A woman may want medical care without police, legal advice without leaving, or just information first.

## A3. What Track 1 expects, and where Leswa delivers it
The official deliverable is: *"A functional mobile, web, or USSD prototype demonstrating confidential reporting, referral connections, and survivor safety protocols."*

| Track 1 expectation | Leswa feature | Demo proof |
|---|---|---|
| Secure and confidential reporting platform | Support-request pathway, consent screen, case code with no identity link | Submit a synthetic report and show the database row has no user ID |
| Tools connecting survivors to legal, health, psychosocial, protection services | Find Support directory, referral request to a recipient | Show the report arriving in the simulated admin inbox with status changes |
| AI-powered assistant guiding women on where and how to seek help | Ask Leswa (Addis AI + verified knowledge base) in Amharic, voice in and out | Live Amharic voice question, spoken answer, "Find Support" handoff |
| Mobile, web or USSD prototype | A USSD simulator: the same support request on a six-screen, feature-phone page | Type a code into the simulator and complete a synthetic support request |
| Survivor safety protocols | Quick exit, cover mode, clear session, crisis card, under-18 stop screen, privacy notice | Press quick exit live on stage, then reopen to the cover screen |

## A4. The judging rubric and exactly how you will score
| Criterion | Weight | What judges look for (from the site) | Your answer | Evidence to show |
|---|---|---|---|---|
| **Safety, Privacy and Do No Harm** | **30%** | Zero-trace mechanisms, data encryption, emergency camouflage, consent frameworks, risk mitigation against retaliation | Quick exit + clear session + cover mode; identity-separated reports; per-referral payload encryption; per-destination consent and referral log; no evidence uploads; synthetic-only banner | Live quick exit and cover toggle; consent screen; schema slide |
| **Impact and Relevance** | 25% | Addresses real Ethiopian GBV stats and survivor realities; urgent need in reporting, psychosocial care or legal coordination | The help-seeking journey gap, built from three sources | Research slide; named real organizations in the directory |
| **Feasibility and Inclusion** | 25% | Amharic, Afaan Oromoo, Tigrinya; low-bandwidth or offline; USSD; simplicity | Three languages through Addis AI; pictures, voice, one question at a time; light app with cached emergency card; a USSD-style simulator in the demo, live USSD/SMS as roadmap | Language switch live; airplane-mode emergency card; USSD simulator and roadmap slide |
| **Innovation and Technical Execution** | 20% | Originality, quality of implementation, working demo on stage | Voice-first guided intake with a separate reporting engine; AI answers only from reviewed knowledge | Working end-to-end demo; architecture diagram |

## A5. The five mandatory principles, mapped
| Principle | How Leswa embeds it |
|---|---|
| Survivor-centred | She chooses: ask, find help, request support, or report. Every question is skippable. |
| Privacy and confidentiality | Minimal data, encrypted optional fields, identity-separated reports, PIN-protected status check |
| Do no harm | No community private messages, pressure-to-stay content is reportable, quick exit, no chat-history clues in the app |
| Responsible AI | Answers only from reviewed entries, "I don't know" fallback, crisis cards are fixed text, AI never submits anything |
| Accessibility and inclusion | Voice, audio replies, icons, simple words, 3 languages, large buttons |

## A6. Non-negotiables (never cut)
- [ ] "SIMULATED DEMO. Synthetic data only. Not connected to any authority." banner on all reporting and admin screens
- [ ] Quick exit and "clear my session" on every full screen (the cover screen shows neither, so nothing there hints at safety features)
- [ ] Crisis/emergency card that works without the AI and is tested in airplane mode on the demo phone
- [ ] Consent screen before any submission
- [ ] No real survivor data anywhere, including testing
- [ ] Honest claims (see A7)

## A7. Claims you may and may not make
| Say | Don't say |
|---|---|
| "Identity-separated reporting: report records have no link to a user account, and sensitive fields are encrypted" (if true in your build) | "Anonymous", "untraceable", or "no one can identify her". Contact details and the description can still identify her. |
| "Sensitive fields are encrypted in the database" | "End-to-end encrypted" (it isn't) |
| "Telegram keeps chat history and shows the account, so we added quick exit, cover mode and guidance to clear the chat" | "Telegram is safe from abusers" |
| "Information comes from reviewed entries; if we don't know, we say so and show verified services" | "The AI is always right" |
| "Services are verified as of [date]" | "These are all the services in Ethiopia" |
| "Demo community posts are synthetic examples; a real community would show members under pseudonyms" | "An anonymous community" or "these are real women's stories" |
| "Leswa is designed to help women feel safe enough to speak up" | "Leswa is completely safe" or "women are guaranteed to be safe" |
| "Opportunities are checked before they're listed" | "Every listing is guaranteed safe" or "Leswa will get you a job" |
| "These organizations are hackathon ecosystem partners, and Her Opportunities could host their verified listings in future" | "Our partners provide jobs, grants or funding" or "[Organization] will hire women through Leswa" |
| "Voice is optional, and audio recordings aren't stored" (if true in your build) | "Voice is fully private" |
| "In the demo, submissions go to a simulated recipient. A real pilot needs a formal partner." | "Leswa reports to the police" or "Leswa referred her", unless an institution has agreed to receive requests |
| "A USSD-style simulator in the demo runs the same support request on a feature-phone screen, with synthetic data" | "Leswa works on any phone without internet", "live USSD", or "we are connected to an operator" |
| "She can withdraw a support request with her case code and PIN while it is still 'submitted'" | "She can erase a request a recipient has already received" |
| "Report and referral dates are stored to the day, with a sequence number for order" | "The database cannot correlate reports by time" |
| "The crisis card is bundled and works with no network on a tested phone" | "The whole app works offline" |

## A8. Rules check
- [ ] Organizers said pre-built work is okay. **Save that message** (screenshot). Ask for the exact scope in writing: code, designs, datasets, third-party APIs (Addis AI).
- [ ] Decide how you will describe sprint-day work: keep a commit history and a "built before / built at the sprint" slide so you are transparent.
- [ ] Participation is women only, teams of 3 to 5, named team leader. Confirm registration is done.

## A9. Reporting and referral pathway map (a two-hour research task, not a project)
**Owner:** Social/Legal lead. **Due:** Day 2. **Why:** so Leswa never invents a process that doesn't exist, and so you can say exactly what is simulated versus what a real pilot would need. You do **not** need agreements with institutions to do this.

For every row, record: source, date, responsible institution, and whether it was **confirmed** (by a phone call or an official document) or **unconfirmed**. The national GBV SOPs (2024) and Case Management Guideline (2025) describe *intended* procedures; get them from the UNFPA Ethiopia pages directly and note that local practice may differ.

| Pathway | Entry point (from sources so far) | What Leswa can do | What Leswa must NOT claim | Status |
|---|---|---|---|---|
| Initial disclosure / needs assessment | Unknown: who assesses first (one-stop centre, women's affairs office, case manager)? | Explain options; show verified entry points | That anyone has been told about her | Unconfirmed: ask |
| Medical | One-Stop Centre at Gandhi Memorial, Menelik II and Tirunesh Beijing hospitals (a city brochure); a UK government page lists five, adding St. Paul's and Abebech Gobena. No phone or hours found. | Show the hospital and say the centre is a candidate, not a confirmed walk-in | That the centre is open, staffed or walk-in today | Unconfirmed: call each hospital |
| Psychosocial | Setaweet's "Alegnta" hotline is likely discontinued: Setaweet's own archive describes it in the past tense (2019–2025). No verified psychosocial hotline remains; counselling rests on one-stop centres. | Say counselling is available through one-stop centres where confirmed; never show the Alegnta short code | That a psychosocial hotline is live, or that Setaweet still answers that line | Alegnta excluded until a call confirms a replacement |
| Legal aid | EWLA 7711, the National GBV Helpline run by EWLA with Ethio Telecom; EWLA footer landline +251-11-5508783 (candidate) | Show 7711 as a candidate with the operator label; explain free legal aid | That EWLA accepted or opened her case | Unconfirmed: call 7711 and 5508783 |
| Police / formal complaint | 991: the hackathon page says "Police Emergency"; one source describes a toll-free Addis GBV and harassment line set up with the city women's bureau and police commission. | Explain what a formal complaint is and that it is her choice; show 991 only with its purpose stated | That 991 is a GBV line, or that a police report was filed | Label disputed: ask who answers |
| Protection / shelter | AWSAD: +251116672290 and hotline 7200, each from one third-party list only. Shelters in Addis Ababa, Adama, Hawassa, Dessie. | Show a referral contact only, never an address | That a bed is available, or that either number is live | Unconfirmed: call both numbers |
| Children (under 18) | Unknown | Stop screen + child-protection information | That the child pathway is handled | Out of scope: roadmap |

**Questions to ask when you call each organization** (write the answers down with the date):
1. What happens when a woman calls or comes in? Who is the first person she speaks to?
2. What are your hours and languages? Is it free?
3. What information do you need from her first? What do you not need?
4. Do you accept requests prepared on a third-party app? (Expect "not yet". That is useful: it is your pilot ask.)
5. What follow-up happens, and who is responsible for it?
6. What would you need from us before a pilot (agreement, training, data rules)?

**Outputs:** (a) knowledge entry 3 is built only from this map; (b) provider cards show "verified [date]" or "not yet verified"; (c) one pitch slide: **"What is simulated in our demo vs what a real pilot needs."**

**Crisis-card rule:** only a number with a logged call behind it appears on the crisis card. Setaweet's Alegnta line is excluded until someone reaches Setaweet and confirms a replacement. If no psychosocial hotline is confirmed, say that counselling is reached through a one-stop centre, and say it as a limitation.

---

## A10. Why the Community and Her Opportunities are in the product
**The belief behind them:** many women won't tell their story until they feel safe. If Leswa only offered a report form, the women who most need it would never open it. So Leswa has to be a place where she can start with **zero disclosure**.

**Demo scope:** this build ships a read-only, synthetic community (F5). The ladder below is the long-term design that the pilot would test.

| Barrier found in your research | Leswa's answer |
|---|---|
| Fear, stigma and gossip stop women from speaking (Admassu 2024; Melesse 2025) | A pseudonymous, read-first community with instant silent blocking |
| Support fades after a few weeks (Admassu 2024) | A place to come back to, with a clear path to Ask Leswa and verified services. It is peer support, not professional care. |
| Informal supporters sometimes pressure women to stay or forgive (Melesse 2025) | Moderation rules against pressure, pinned banners, and verified resources under advice threads |
| Financial dependence keeps women from leaving or continuing legal cases (Melesse 2025; Admassu 2024) | Her Opportunities: verified jobs, training, scholarships and financing information |

**The ladder:** read, then react, then comment, then post, then ask Leswa, then find support, then request help or report. She chooses how far to go, and she can stop at any rung. Pitch line: *"She doesn't have to say anything to get started."*

**Honest limits:** peer space is not professional support; moderation is real work and needs trained people in a real launch; the research behind these links is qualitative and local, so describe it as such.

---

# PART B: BUILD SPECIFICATION

## B1. Priority layers (cut from the bottom)
| Priority | Scope | Status target |
|---|---|---|
| **P0** | Foundation + safety layer, Get Help & Report (support request only; the incident report is roadmap), Find Support, Ask Leswa, simulated admin inbox | Done and tested by Dec 4 |
| **P0.5** | USSD simulator (F10): six screens on the same reporting engine, synthetic only | Done by Dec 4; first to cut if the core slips |
| **P1** | Read-only Community (Kagatemegn and Amakirgni) with labelled synthetic posts, no accounts | Done by sprint mid-day |
| **P2** | One static Binawkew card with Listen, Her Opportunities (job board, the four sections, saved list, Share an Opportunity with a basic admin review queue), profile/settings polish | Done by 15:00 sprint day, only after P0 and P1 are stable |
| **P3** | Partner portal and partner accounts, bulk opportunity tools, provider/knowledge admin screens, extra languages polish | Only if time |

**Demo scope (Revision 10):** one reporting pathway, a read-only synthetic community, one static Binawkew card and a USSD simulator (F10). Everything else marked roadmap is design, not build.

**Cross-cutting, P0 from Day 2:** Amharic-first and visible voice (B2b) apply to every screen from the start. They are not extra features. The Share an Opportunity review queue must never delay the reporting flow.

## B2. Stack
| Layer | Choice | Why |
|---|---|---|
| Frontend | React + Vite + Tailwind, mobile-first, `@telegram-apps/sdk` or `window.Telegram.WebApp` | Fast, hosts anywhere |
| Fonts | Noto Sans Ethiopic with system fallback | Ge'ez script renders reliably |
| Backend | Node (Express or Hono) or Python (FastAPI) | Addis AI has official Node and Python SDKs |
| Database | Supabase Postgres | Auth, row-level security, quick setup |
| AI | Addis AI: chat, Scribe (speech-to-text), voice (text-to-speech), translation | Amharic, Afaan Oromoo, Tigrinya |
| Hosting | Vercel/Netlify (frontend), Render/Railway/Fly (backend) | HTTPS needed for Telegram |
| Bot | @BotFather, Mini App URL set | |
| USSD simulator | A server-rendered page on the same backend; no new framework and no operator connection | Shows the flow on a feature-phone screen |

**Rules:** the Addis AI key and the encryption key live only in backend environment variables. Never in the frontend. Verify Telegram `initData` signature on the backend (HMAC with the bot token) before trusting any Telegram user data.

## B2b. Platform-wide rules: Amharic first and visible voice

**Amharic first (every screen)**
- The default language is `am` (አማርኛ) from the very first screen. Don't pick the language from the phone's or Telegram's language setting, and never start in English. The switcher shows አማርኛ as selected.
- A language switcher is visible in the header on every screen. Switching updates the whole interface, not only the current screen, and she can change it at any time.
- Languages listed: Amharic, English, Afaan Oromoo, Tigrinya. Afaan Oromoo and Tigrinya are marked "preview" until native speakers have reviewed their content.
- Strings live in i18n files, each with `status: reviewed | pending`. No English placeholder text on Amharic screens. If a string isn't ready in her language, show the reviewed Amharic text (or English if there is none) with a visible "Translation pending" tag. Never present machine-translated text as reviewed content.
- Bundle Noto Sans Ethiopic with the app (don't rely only on a font CDN), body text at least 16px, line height about 1.5, and test long Amharic words on a small phone.
- Applies to: welcome, onboarding, home, navigation, Ask Leswa, Get Help & Report, Find Support, Community, Her Opportunities, Binawkew, settings, consent screens, emergency guidance, reporting and status pages.

**Visible voice (three places)**
Voice must look like a real way to use Leswa, not a decorative icon. Use labelled buttons ("Ask by voice", "Listen"), in the current language, with the icon beside the words.
1. **Ask Leswa:** a prominent labelled mic plus a typing box (F2).
2. **Get Help & Report:** "Need help answering? Talk to Leswa" at the start of the flow (F3).
3. **Knowledge and learning screens, and Binawkew:** a visible Listen button (F6, F6b).

**Rules for all voice features**
- Voice is always optional. **Nothing auto-plays.** Every audio has a text version, and a typed fallback is always there.
- Voice is a guidance and accessibility layer. It never controls the reporting engine, never submits, and never chooses a recipient.
- **Recordings aren't stored.** Audio goes to speech-to-text and is discarded. The transcript appears for her to edit, and nothing is saved until she confirms. Her assistant conversation is never attached to a report automatically.
- Sensitive read-backs (her own answers) play only when she taps, with a one-time notice: "Sound may be heard by others. Use headphones, or read it on screen."
- Check Addis AI's data-retention terms before any real use. In the demo, only synthetic content goes through it.
- Voice states to design and build: idle, recording, listening, transcribing, preview and edit, sending, playing, error with retry.

## B3. Architecture
```
Telegram Mini App / Browser  (React UI, i18n, safety controls)
USSD simulator page  (server-rendered, feature-phone menu)
            |  HTTPS
        Backend API
   +--------+--------------------------+
   |        |                          |
 Assistant  Reporting engine       Community + Admin
 service    (state machine,         services
   |        validation, consent,
   |        encryption)
   |             |                      |
 Retrieval   reports / consent /     users (hashed ID) / posts /
 (knowledge  status_events           comments / blocks / flags
  entries)        |                      |
   |         Supabase Postgres  --------+
 Addis AI (chat, STT, TTS)
```
**Hard separation:** the assistant explains and helps. The reporting engine alone controls fields, validation, consent, submission.

**USSD simulator:** a small web page styled as a feature-phone menu. It posts to the same reporting engine with `channel = 'ussd'` and holds the phone number in memory for the session only. It is not connected to an operator or an aggregator.

## B4. Database schema (starting point)
```sql
-- Community identity (the ONLY place a Telegram link exists; never joined to reports)
create table users (
  id uuid primary key default gen_random_uuid(),
  tg_hash text unique not null,          -- HMAC(telegram_id, SERVER_SECRET), not the raw ID
  pseudonym text not null,               -- 'Leswa Sister 102'
  language text default 'am',
  status text default 'active',          -- active | restricted | banned
  created_at timestamptz default now()
);

create table providers (
  id uuid primary key default gen_random_uuid(),
  name text not null, category text[] not null,
  description jsonb,                     -- {am, om, ti, en}
  services text[], languages text[],
  phone text, website text, hours text,
  public_location text, city text,
  accepts_referrals boolean default false,   -- true only for the simulated recipient in the demo
  verified_on date, verified_how text,       -- 'phone call', 'official website'
  is_active boolean default true
);

-- REPORTS: a shell only. No user_id, no narrative, no contact details.
-- Identity-SEPARATED, not anonymous: the content lives in each referral's own payload.
create table reports (
  id uuid primary key default gen_random_uuid(),
  case_code text unique not null,
  pin_hash text,
  pathway text not null default 'support_request',  -- incident_report is roadmap; unused in the demo
  age_group text, language text,
  is_simulated boolean not null default true,
  created_on date default current_date
);

-- One row per destination. A request for medical help and for legal aid is two referrals.
-- The shared values and any narrative live in payload_enc, encrypted separately per referral,
-- so a destination can only ever read what she chose to share with it.
create table referrals (
  id uuid primary key default gen_random_uuid(),
  seq bigserial,                          -- display order; no clock time is stored
  report_id uuid references reports(id),
  destination_id uuid references providers(id),   -- the simulated recipient in the demo
  channel text not null default 'telegram' check (channel in ('telegram','ussd')),
  need text not null,                    -- medical | psychosocial | legal | protection | police_info
  fields_shared text[] not null,         -- names of the fields she agreed to share
  payload_enc text,                      -- AES-256-GCM JSON of those values, one payload per destination
  status text not null default 'submitted',   -- submitted | received | in_progress | referred | closed | withdrawn
  acknowledged_on date,
  created_on date default current_date
);
create table consent_records (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid references referrals(id),
  fields_consented text[] not null,      -- backend must check this equals referrals.fields_shared
  consent_text_version text not null,
  consented_on date default current_date
);
create table status_events (
  id uuid primary key default gen_random_uuid(),
  seq bigserial,
  referral_id uuid references referrals(id),
  status text not null, note text,
  created_on date default current_date
);

create table knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  collection text not null,              -- gbv | rights | procedures | safety | medical | legal | psychosocial | support_others | about
  topic_tile text,                       -- understanding | rights | advice | finding_help | reporting | supporting
  language text not null,
  title text, body text not null,
  keywords text[], source text,
  reviewed_by text, reviewed_on date,
  audio_url text,                        -- pre-generated TTS for this entry
  status text default 'draft'            -- draft | approved
);
create table knowledge_cards (          -- Binawkew
  id uuid primary key default gen_random_uuid(),
  language text, title text, body text, link_to text,
  status text default 'approved', position int
);

create table posts (
  id uuid primary key default gen_random_uuid(),
  type text not null,                    -- experience | question
  author_id uuid references users(id),
  category text, body text not null,
  status text default 'visible',         -- visible | pending | held_danger | removed | deleted_by_author
  contains_danger boolean default false, -- crisis-phrase check at submit; held posts are never published
  created_at timestamptz default now()
);
create table comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id), author_id uuid references users(id),
  body text not null, status text default 'visible',
  created_at timestamptz default now()
);
create table reactions (post_id uuid, user_id uuid, kind text, primary key (post_id, user_id));  -- kind: hear_you | not_alone | thank_you
create table blocks (blocker_id uuid, blocked_id uuid, primary key (blocker_id, blocked_id));
create table content_flags (
  id uuid primary key default gen_random_uuid(),
  target_type text, target_id uuid, reporter_id uuid,
  reason text, status text default 'open',
  created_at timestamptz default now()
);
create table partner_organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null, org_type text,     -- ministry | bank | training_provider | un_agency | donor_agency | employer | university | ngo | other
  website text,
  is_hackathon_partner boolean default false,
  relationship_with_leswa text default 'none',   -- none | listing_source | formal_partner
  commitment_confirmed_on date, commitment_notes text   -- fill ONLY when confirmed in writing
);
-- Published listings only. User submissions never write here directly.
create table opportunities (
  id uuid primary key default gen_random_uuid(),
  category text not null,                -- job | education | training | entrepreneurship
  title text not null, organization text, partner_id uuid references partner_organizations(id),
  description text,
  employment_type text,                  -- full_time | part_time | freelance | internship | apprenticeship | flexible | self_employment (jobs)
  location text, region text,
  remote_status text,                    -- remote | on_site | hybrid
  experience_level text,                 -- none | entry | mid | senior
  education_required text,               -- none | secondary | diploma | degree
  skills text[],
  eligibility text, cost text,
  compensation text,                     -- only when verified and provided
  deadline date, apply_url text, source text,
  employer_type text,                    -- public | private | ngo | university | other
  charges_fee boolean default false,     -- shown as a visible badge
  requires_travel boolean default false,
  verified_on date, verified_how text,
  is_sample boolean default false,       -- true for all demo data; shown as "Sample (demo)"
  created_by text, approved_by text, approved_on date,
  status text default 'draft'            -- draft | approved | hidden | expired
);
-- Where a woman's "Share an Opportunity" lands. An admin reviews it before anything is published.
create table opportunity_submissions (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid references users(id),        -- pseudonymous community account; never shown publicly
  category text, title text, organization text, description text,
  apply_url text, deadline date, location text, extra_info text,
  status text default 'pending',         -- pending | in_review | approved | rejected
  reject_reason text,                    -- scam | expired | no_official_source | duplicate | fee_required | other
  reviewed_by text, reviewed_on date,
  published_opportunity_id uuid references opportunities(id),
  created_at timestamptz default now()
);
create table opportunity_flags (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid references opportunities(id),
  reason text, created_at timestamptz default now()
);
create table saved_opportunities (
  user_id uuid references users(id),
  opportunity_id uuid references opportunities(id),
  saved_at timestamptz default now(),
  primary key (user_id, opportunity_id)
);
create table audit_log (id uuid primary key default gen_random_uuid(), seq bigserial, admin_id uuid, action text, target text, at date default current_date);
```
**Security notes**
- Turn on Row Level Security. Each referral's payload is readable only by the admin role through the backend, never from the client, and only for that referral's destination.
- Encrypt each `referrals.payload_enc` separately with AES-256-GCM and a fresh nonce, key in an environment variable. There is no report-level narrative or contact column. Describe it as "field-level encryption at rest", not end-to-end.
- Hash the PIN with argon2 or bcrypt. Case codes should be random and unguessable.
- Separate identity from reports in the application, the logs and the authorization rules, not only in the schema: report routes don't read the session, never log bodies, IPs or phone numbers, community code can't query report tables, and admin access to a referral is limited and written to `audit_log`.
- **Withdraw:** `POST /reports/withdraw` takes the case code and PIN and succeeds only while every referral is still `submitted`. Once a recipient has received one, the app says so, marks the request `closed` (not deleted), and offers the recipient's contact instead. Never imply that a recipient's copy was erased.
- **PIN lockout:** five wrong PIN attempts for the same case code lock status and withdraw lookups for 15 minutes. The counter lives in memory, keyed on the case code; no IP address is stored.
- **Time precision:** report, referral, consent, status and audit dates are stored to the day (`date`); ordering uses `seq`. No clock times are kept. Referrals of the same report still share a `report_id` by design, and the plan does not claim otherwise.
- **USSD:** the simulator keeps the phone number in memory for the session only. It is never written to the database or the logs. Referrals from it carry `channel = 'ussd'`.

## B5. API outline
| Route | Purpose |
|---|---|
| `POST /auth/telegram` | Verify `initData`, return a session for community features only |
| `POST /assistant/message` | `{text, tile?, language}` returns answer + entry IDs + optional audio URL |
| `POST /stt` | Audio in, text out (Addis Scribe). The audio is never stored. |
| `POST /tts` | Text in, audio out; serve pre-generated audio first. Called only when she taps Listen. |
| `POST /ussd` | `{sessionId, text}` returns the next screen of the USSD simulator; synthetic data only, phone number in memory only |
| `GET /providers?category=&lang=` | Directory |
| `POST /reports/draft` / `PATCH /reports/:draft` | Save steps (kept in memory or short-lived storage until consent) |
| `POST /reports/submit` | Needs a consent payload per destination; creates the report and one referral per destination, each with its own encrypted `payload_enc`; returns `case_code` |
| `POST /reports/status` | `{case_code, pin}` returns the status events of each referral; five wrong PINs lock it for 15 minutes |
| `POST /reports/withdraw` | `{case_code, pin}`; succeeds only while every referral is `submitted` |
| `GET /posts` | Public read, no account needed |
| `POST /posts`, `/comments`, `/reactions` | Community writing (creates a pseudonym on first use); posts pass the danger and keyword checks |
| `DELETE /posts/:id` | Author deletes her own post |
| `POST /blocks`, `POST /flags` | Safety |
| `GET /cards/current` | Binawkew: the one static card in the demo |
| `GET /opportunities?category=&q=&location=&remote=&experience=&employment_type=&education=` | Approved, unexpired listings only |
| `GET /opportunities/:id` | Full details |
| `POST /opportunities/:id/save`, `DELETE ...` , `GET /me/saved` | Saved list (needs the pseudonymous account) |
| `POST /opportunity-submissions`, `GET /me/submissions` | Share an Opportunity; creates a `pending` submission and lets her see its status |
| `POST /opportunities/flag` | "Report a suspicious listing" |
| `GET /admin/opportunity-submissions` | Review queue |
| `POST /admin/opportunity-submissions/:id/approve`, `.../reject` | Approve creates a listing; reject needs a reason code |
| `/admin/*` | Moderation, simulated reports, providers, content (admin auth) |

**Demo scope:** community writing (`/posts`, `/comments`, `/reactions`), blocks and the moderation queue are roadmap (F5). The routes stay here for the pilot spec.

## B6. Safety layer (this is the 30%)
Build this in the first two days.

1. **Quick exit (every screen).** A persistent corner button labelled neutrally **"Close"** (never "Exit", "SOS" or "Help"), a triple-tap on any non-text area, and three Escape presses on desktop. Triple-tap is disabled over text boxes and links so it never fights selection or zoom. Action: clear the draft, the on-screen case code, in-memory state and `sessionStorage`, then inside Telegram call `Telegram.WebApp.close()`; in a browser use `location.replace('https://[a neutral site]')`, so Back doesn't return to Leswa. It **keeps** `private_entry` and the chosen language, so the next open still shows the cover. Only **Clear my session** and **Reset app** wipe `localStorage`. Quick exit clears the app's own local state only. It does not remove Telegram chat history, browser history, notifications, screenshots, network logs or server records, and the app says so.
2. **Clear my session.** Wipes `localStorage` and `sessionStorage`, including the draft, the case code on screen, the language choice and the private-entry PIN. Confirm with one tap. It is the stronger action; quick exit is the quick one.
3. **Cover mode.** If someone else opens Leswa, it looks like an ordinary jobs-and-learning app, and the help features appear only after she unlocks them. Full spec in B6c. Notifications must be generic or off by default.
4. **Crisis card.** Static content bundled with the app, with only numbers that carry a logged confirmation, readable and audible with no AI call. Triggered by (a) the "Find Immediate Help" tile, (b) "yes" to immediate danger, (c) crisis phrases in chat. Show on first load for any screen she can reach it from in one tap. Test it in airplane mode on the demo phone; don't assume the cache works.
5. **Under-18 stop screen.** If age is under 18, stop the adult questionnaire and show child-protection and helpline information plus "a professionally reviewed child pathway is on our roadmap". This is a hackathon placeholder, not a child-protection process, and you should say so.
6. **Identity separation (not anonymity).** The `reports` table has no `user_id`, report endpoints don't read the session, report routes don't log bodies, IPs or phone numbers, and community code can't query report tables. Contact details and the description can still identify her, so both are optional, encrypted, and carry a warning. Community identity uses `tg_hash` and a pseudonym.
7. **Consent and referral log.** One referral per destination, with exactly which fields she agreed to share with that destination.
8. **PIN status check and withdraw.** Case code + PIN, no "Leswa" in any notification text. Five wrong attempts lock lookups for 15 minutes (counter in memory, keyed on the case code). She can withdraw while every referral is still `submitted`; after receipt the app says so and offers the recipient's contact.
9. **Telegram honesty screen** in settings: Telegram keeps chat history and shows the account; how to archive, mute, or delete the chat; use the quick exit.
10. **Free-text warning:** "Please don't include names or exact addresses."
11. **No evidence uploads, no precise location, no photos** in this version.
12. **Rate limiting and basic abuse protection** on report and chat endpoints so a demo flood doesn't break things.

## B6b. One-page threat model (write it on Day 2, show it as a slide)
| Threat | Mitigation in the prototype | Remaining risk (say it honestly) |
|---|---|---|
| Partner checks her phone or sees the Telegram chat | Quick exit, cover mode, clear session, neutral notifications, honesty screen | Chat history, screenshots and notifications can still exist |
| Database leak | Per-referral encryption, no identity link, PIN hash, minimal fields | A shared description or contact detail may still identify her if she types them |
| Two reports correlated by time | Dates stored to the day, ordering by `seq`, no clock times | Referrals of one report still share a report id; a recipient could compare notes |
| Insider or admin misuse | Role-limited admin access, audit log, admins see only the fields shared | Needs training and policy in a real pilot |
| Fake or malicious reports | Rate limiting, recipient triage, no promised outcomes | Cannot be fully prevented |
| Prompt injection or harmful advice from the AI | Answers only from reviewed entries, crisis pre-check, number filter, fixed crisis text | Model errors are still possible; keep the fallback to verified services |
| Doxxing in the community | Read-only synthetic feed in the demo; roadmap: pseudonyms, keyword flags, pre-moderation, instant block, no private messages | Moderator workload |
| Over-trusting the simulation | Visible banner, honest wording rules (A7) | Depends on the team saying it right on stage |

## B6c. Cover mode: if someone else opens Leswa on her phone
**Goal:** if a person who isn't her opens Leswa, they see an ordinary jobs-and-learning app, not a GBV service. The rubric names "emergency camouflage modes", so this is also visible proof for the 30% safety score. **Honest limit:** it is a speed bump for a casual look, not protection against a determined person.

**Two views**
- **Cover screen:** the default whenever she has set up private entry.
  - Shows only Her Opportunities (jobs, training, scholarships, entrepreneurship) and general learning tips (money, health, digital skills).
  - Bottom nav: Home, Opportunities, Learn, Profile.
  - No Ask Leswa, Get Help & Report, Find Support, Community or crisis wording anywhere.
  - The content is real and useful, not an empty fake, so it doesn't look suspicious. In the demo it is labelled sample content.
- **Full screen:** everything in Leswa, shown only after she unlocks it.
- **No safety controls on the cover screen.** It has no quick-exit button, no privacy chip and no "Switch to cover" button, because those would hint that the app has something to hide. They appear on the full screen only. The cover profile has one neutral **"Reset app"** button that does the same thing as "Clear my session".

**Cover imagery and layout**
- Calm illustrations, not photos: a woman at a laptop, a sewing or craft workshop, a small market stall, a notebook with savings, a student with books. Flat, warm, light SVGs (under about 30 KB each) so they load on weak data.
- Avoid anything that signals a GBV service: ribbons or campaign symbols, shields, locks, broken chains, hands reaching out, hearts, fists, silhouettes in distress, words like "safe" or "support" in headings.
- No photos of real women (privacy, and a photo can be recognized). Credit or license every illustration.
- The cover home, top to bottom: header (Leswa name and language chip only), a short greeting, a hero card for Her Opportunities, two or three opportunity cards (each labelled "Sample (demo)" in the demo), a "Learn" row (money, CV writing, digital skills, health), and the bottom nav (Home, Opportunities, Learn, Profile).
- The loading screen shows only the logo, with no tagline.
- A link that points to a locked screen opens Cover, not a PIN prompt.

**Unlock and return**
- **Unlock:** a PIN (4 to 6 digits) or a discreet gesture (for example, long-press the logo for 2 seconds). There is **no visible "unlock" button**. She chooses the method in first-run setup, tries it once, and sees how to use it.
- **Wrong PIN or gesture:** stays on the cover screen with no error message.
- **Back to cover:** a one-tap **"Switch to cover"** button on every full screen. It is softer than closing Telegram, which can look suspicious. It also returns automatically after 60 seconds of inactivity, when the app goes to the background, and on quick exit.
- **First-run setup (her choice, never forced):** after the language and promises screens, one screen, "Set up your private entry", with three buttons:
  1. **Set up now:** choose gesture and PIN, or gesture only, and try it once.
  2. **Not now:** continue to the full home. No banner and no reminder; she can set it up later from Profile.
  3. **I don't want to set this up:** continue to the full home, with cover mode off and **no reminders, ever**. She can still set it up later.
  Show the unlock on the full screen the first time. If she forgets her PIN, "Reset app" on the cover profile screen wipes local data and restarts setup.

**No reminder banner.** If she chooses "Not now" or "I don't want to set this up", nothing nags her. The three first-run choices and the Profile entry are the whole mechanism.

**Set it up any time.** Profile (full screen) always has a "Private entry" item: set up, change PIN or gesture, or turn cover mode on or off. This works whether she skipped it, declined it, or finished it long ago.

**Where the choice is stored (device only, never on the server):** `private_entry = { status: not_asked | set_up | later | declined }`. "Reset app" clears it. If `status` is `declined` or `later`, Leswa opens on the full screen.
- **Storage:** a salted hash of the PIN stays on the device only. No server copy. Quick exit keeps it and the language; "Clear my session" and "Reset app" delete it.

**Wording rules for anything visible on the cover screen:** avoid the words violence, abuse, GBV, report, survivor, shelter, safe, support, and the phrase safe house. Page and chat titles stay neutral. No "recent", "history" or "continue where you left off" lists. Saved opportunities may appear on the cover screen; nothing else from the full screen does.

**Notifications and voice**
- No notifications by default. If she turns them on, the text is generic ("New tips for you") with no badge counts.
- Audio never auto-plays. On the cover screen, audio is only for cover content. On the full screen, Listen shows the headphones notice from B2b.

**Telegram front door (before the app opens)**
- Neutral bot name, username, icon and description.
- `/start` sends one neutral message with **Open** (launches the Mini App) and **Not now** buttons. Send bot messages silently.
- After the app opens, the bot can delete its own greeting and her Start tap. Telegram's docs say bots can delete their own messages and incoming messages in private chats, and one copy says only within 48 hours. Test this before relying on it.
- Roadmap: a neutral printed card with a QR code that opens the Mini App link directly.
- A "Hide Leswa in Telegram" guide (archive, mute, passcode lock). Menus vary by version, so check the steps on a real phone.

**Limits to say out loud (and in the settings screen)**
- The bot's name can still show in her chat list and search, and Telegram keeps the chat unless she deletes or archives it.
- Someone who knows to look for a hidden entry, or who demands she open it, can still see everything.
- A PIN prompt can itself look unusual, which is why the gesture is an option.
- Cover mode reduces risk but cannot remove it.

**Demo:** add a hidden demo override (for example, `?demo=full`) so judges can see every screen. In the pitch, show the cover screen first, unlock it, then switch back and use quick exit.

**Done when:** the first-run screen offers all three choices; neither "Not now" nor "I don't want to set this up" triggers a banner; Profile lets her set up, change or turn off private entry at any time; after setup a fresh open shows the cover screen; a wrong PIN looks the same as no PIN; unlock works; it returns after 60 seconds idle and on background; "Switch to cover" is one tap on every full screen; a text search of the cover screens finds none of the blocked words; and a tester who opens it cold says it looks like a jobs-and-learning app.

## B7. Feature specs and "definition of done"

### F0. The first 30 seconds: feeling safe before she trusts
Nothing else in Leswa matters if she closes it in the first few seconds. Design and test this before polishing anything else.

**Before she even opens the app (Telegram bot)**
- Choose a **neutral bot name, username, icon and description**. They show in her chat list and in link previews, so avoid words like "violence" or "abuse" there. Say something like "Information, support and opportunities for women".
- Write the bot description in plain words: "You don't have to tell us anything."

**The first screen (no login wall)**
1. **No login, no name, no phone number, no permission pop-ups.** Don't ask for notifications, microphone or location until she taps something that needs it, and explain why at that moment.
2. **Language first:** big buttons with the language names, Amharic selected by default, and a speaker icon that reads the screen aloud.
3. **Three plain promises, each with an icon and audio:**
   - "You don't have to tell us anything."
   - "The exit button is always here." (show it, don't just say it)
   - "We don't show your name. You can delete what you write."
   Have your legal lead review every word so nothing promises more than the build does (see A7).
4. **A visible privacy status chip** in the header: "Private mode: Quick exit • Cover • Clear". One tap opens the three tools.
5. **One-time Telegram note**, kept short: "Telegram keeps your chat. Tap here to hide Leswa now." with a one-tap switch to cover mode.
6. **Then the home screen**, with Ask Leswa and Community as the gentle first doors, and Get Help & Report one tap away.

**The welcome rule (first screen and home)**
- A warm Amharic greeting, spoken like a sister or a friend, not an institution.
- Calm, familiar colours and gentle illustrations. No alarm styling, no clinical look.
- Simple words, no blame, no "you must".
- The first thing she sees is welcome, not a form or a warning.
- She is never rushed, and nothing is asked of her.
- In cover mode, keep the same warmth but stay inside the cover vocabulary (B6c).

These are design goals, not guarantees: say "designed to feel safe", never "is safe" (A7).

**Look and tone**
- Calm colours, no red alert styling, no photos of injured women, no dramatic imagery. Warm, plain illustrations and large, readable Amharic text.
- Every sentence short enough to read once, in her language.
- No engagement tricks: no streaks, no "come back" notifications, no counters of people online.
- **Don't show partner logos (UN Women, MiNT, Enat Bank, GIZ, ALX) in the app unless they've agreed.** Borrowed trust that isn't real is a risk.
- Load the first screen in about 3 seconds on a slow connection, so it never looks broken.

**Trust test (cheap, do it twice)**
- Day 4: show the first screen to two women outside the team for 10 seconds, then ask: "Would you feel safe opening this? What worried you?"
- Dec 6 to 11 (if you're a finalist): repeat with 5 to 10 women using synthetic scenarios only, and fix the top three concerns.

**Done when:** the first screen has no login or permission request, language choice and the three promises work with audio, the exit button and privacy chip are visible, the bot name and description are neutral, and at least two outside women said they'd feel okay opening it.

### F1. Home
Amharic-first welcome in the tone from F0. Header: language selector, privacy chip, quick exit. Cards, in this order: **Ask Leswa** (with a visible mic button and "Ask by voice / Type your question"), Get Help & Report, Find Support, Community (Kagatemegn and Amakirgni), Her Opportunities, and the Binawkew card with a Listen button. Bottom nav: Home, Community, Get Help, Opportunities, Profile.
**Done when:** the home screen opens in Amharic on a fresh install, loads under about 3 seconds on throttled "Slow 3G", the mic and language selector are visible without scrolling on a small phone, all cards navigate, and the language switch changes every label.

### F2. Ask Leswa (assistant)
- Six visual tiles: Understanding GBV, My Rights, I Need Advice, Finding Help, Reporting Options, Supporting Someone. Tile selection sets the knowledge collection filter.
- **Voice and text, both obvious.** On first open, a short message in Amharic: "You can speak to Leswa or type your question. I'll help you understand your options." Below it: a large labelled **Ask by voice** button and a **Type your question** box side by side, then suggested questions.
- **Voice states:** idle, recording (animated indicator and "Listening..."), transcribing, **transcript preview with an Edit option**, Send/Confirm, playing the answer, and an error state with Retry and "Type instead". She controls whether to use voice or text at every step.
- **Output:** every answer appears as text first, with a **Listen** button. Audio never auto-plays.
- Retrieval: filter by tile and language, rank entries by keyword overlap, send the top 3 entries to Addis AI chat with the system prompt (B8). I haven't confirmed that Addis AI offers embeddings, so don't depend on them; keyword/tag retrieval is fine for a small reviewed knowledge base.
- Every answer ends with relevant next actions (buttons): "Find Support", "See reporting options", "Emergency numbers".
- Fallbacks: STT fails, show typing box. TTS fails, show text. No matching entry, say so and show verified services.
**Done when:** 20 test questions (B11) pass in Amharic, 10 of them in one more language, crisis phrases trigger the crisis card, the voice loop works on two real phones, and a first-time tester finds both the mic and the typing box without any instructions.

### F3. Get Help & Report
Three big choices.
- **A. Find Immediate Help:** crisis card + one-tap call buttons.
- **B. Access Support Services:** categories, provider cards (F4).
- **C. Submit a Report:** one pathway in this build, explained first.
  1. *Confidential support request:* language, support wanted, safe contact way/time (optional), recipient, consent, submit. She can add an optional short description; it is stored only in the referral payload of each destination she chooses.
  2. *Incident report:* roadmap only, and the screen says so in one line rather than hiding it. The schema keeps the `pathway` value for later; nothing in the demo collects it.

Flow: explain confidentiality, choose pathway, age check (under 18 goes to stop screen), safety questions (immediate danger and others), questions one at a time (every one skippable, all single-tap choices except the optional description), read-back, edit, then for each need she picked: the destination and the exact fields shared with it, consent per destination, submit, case code + PIN screen, status page. From the status page she can withdraw while every referral is still `submitted`. The after-submit screen must say truthfully what happened: in the demo, "sent to a simulated recipient". Never "we reported this to the police".
Each question has an icon, a spoken version, and plain words (example: "Does someone stop you from using your own money or working?").

**Voice guidance, visible at the start of the reporting journey:** a clear card, **"Need help answering? Talk to Leswa."** It says Leswa can read questions aloud, explain a difficult question, explain what information is being asked and why, let her answer by voice, turn spoken answers into editable text, read her answers back, and explain consent before submission.
- She can always type instead, skip optional questions, edit any transcribed answer, listen again, and continue without voice.
- **The reporting engine stays in charge.** Voice only fills the current field, and she confirms it. Her conversation with Leswa is never forwarded to the report. The AI never submits or picks a recipient.
- Sensitive read-backs play only when she taps, with the headphones notice from B2b. Audio recordings are not stored.
**If immediate danger = yes:** stop the questionnaire and show the crisis card, offer to continue later.
**Done when:** a synthetic report goes end to end in under 2 minutes, appears in the simulated admin inbox as one referral per need, status changes show on her status page, the report row has no user link, each referral opens only its own payload, withdraw works before receipt, five wrong PINs lock lookups for 15 minutes, and nothing is submitted without a consent tap per destination.

### F4. Find Support (directory)
Categories: Medical, Psychological, Legal, Shelter/protection referral, Women's organizations, Social support. Cards show name, services, languages, hours, verified date and how, action buttons (Call, Directions, Website). Shelters show "ask about referral" and a hotline or office contact, never an address.
**Done when:** at least 5 verified-by-phone providers (see B9), each with a verified date, and the filter works in all languages you ship.

### F5. Community (Kagatemegn and Amakirgni): the "safe enough to speak" space
This is the front door to Leswa, not a side feature (see A10).

**Demo scope (Revision 10): read-only and synthetic.** The build shows Kagatemegn and Amakirgni as read-only feeds of labelled synthetic example posts. No accounts, reactions, comments, posting, blocks or moderation queue in the demo. The trust ladder and safeguards below are the long-term design, kept for the roadmap slide and the pilot.

**The trust ladder (roadmap)**
1. **Read only.** Browse stories and answers with no account and nothing to post.
2. **React only.** Three supportive reactions: "I hear you", "You're not alone", "Thank you for sharing". No counts shown and no downvotes, so there is no popularity pressure.
3. **Comment.**
4. **Post.**
A pseudonym is created only when she first reacts, comments or posts.

**Core mechanics:** one post model with a `type` field; pseudonyms only; no private messages; a ⋮ menu with Hide, Block, Report; block is instant and silent to the blocked person; she can delete her own posts at any time.

**Safeguards**
- A gentle warning above every post box: "Please don't include names, places, or your workplace."
- **Danger hold.** At submit, run the crisis-phrase check from B10. If it matches, set `held_danger` and do not publish. Show the author a private message with the crisis card and "Talk to Leswa". Never forward the post to anyone without her consent.
- **Pre-moderation.** Experience posts stay `pending` until a moderator approves them. Keyword flags for phone numbers and names also set `pending`.
- **Amakirgni.** A pinned banner ("Advice from other women is not medical, legal or professional advice"), verified resources shown under each question by category, and "Talk to Leswa privately" under every post.
- **Report reasons** include victim-blaming and **"Pressuring her to stay, forgive, or stay quiet"** (Melesse found informal supporters sometimes did exactly that).
- **One-page moderation guideline** (Domain lead writes it): what gets removed (blame, pressure to stay or reconcile, identifying information, threats, harassment, promotion, fake offers) and how moderators respond to a woman who appears to be in danger.
- **Demo content:** only posts clearly labelled "Example post (synthetic)". Never real women's stories. Say in the pitch that a real launch needs moderators trained with partner organizations.

**Done when (demo):** a visitor reads Kagatemegn and Amakirgni with no account, every post is labelled "Example post (synthetic)", and no control invites her to react, comment or post.
**Done when (roadmap):** a reaction works without a comment; a danger phrase holds the post and shows the crisis card; block hides content instantly; she can delete her own post; the admin queue removes content and suspends a user.

### F6. Binawkew
One static, human-reviewed card for everyone in the demo, with an optional **Listen** button (never auto-plays) and a "Learn more" deep-link to a feature. The 8-to-10-card rotation by time slot is roadmap, not built.
**Done when:** the same card renders on every open and every device, Listen works, and there is no time-slot logic in the demo.

### F6b. Knowledge and learning screens: "Listen" everywhere
Applies to GBV awareness, women's rights, forms of violence, reporting information, safety information, support-service explanations, and Binawkew cards.
- Each entry shows the text with a visible **Listen** button, and she can switch between reading and listening. Audio is pre-generated per entry and language (B8, B10), so it works quickly and cheaply.
- Never force audio. Show a small text hint ("You can listen to this") on first use.
- The language selector stays visible. If audio isn't ready in her language, hide Listen and show "Audio pending" rather than playing a wrong-language voice.
- The point to communicate in the design: Leswa works for women who find reading or typing difficult.
**Done when:** every knowledge screen has a working Listen button in Amharic, nothing plays automatically, and the text is always available.

### F7. Her Opportunities: economic empowerment (P2)
**Vision.** Her Opportunities is not a page of job links. It is the section of Leswa that helps women find practical routes to income, education and skills. Financial dependence can make it harder to leave an unsafe situation or make independent choices (Melesse 2025; Admassu 2024; both qualitative). Leswa doesn't promise that a job solves GBV or guarantee any listing. It helps women access opportunities that may strengthen their independent choices.

**Structure:** one `opportunities` table with a `category` (job, education, training, entrepreneurship). The sections below are filtered views.

| Section | What it contains | Notes |
|---|---|---|
| **Overview** | Featured and closing-soon listings, section tiles, Share an Opportunity button, Saved link | Entry point |
| **Job Board** | Full-time, part-time, remote, freelance, entry-level, internships, apprenticeships, flexible work, self-employment | Details below |
| **Education & Scholarships** | Scholarships, university opportunities, grants, online courses, certifications, digital skills, vocational training, fellowships | Eligibility, deadline, location, cost (if any), official source |
| **Skills & Training** | Digital skills, entrepreneurship training, financial literacy, business management, professional development, vocational skills, freelancing skills | Useful without a degree |
| **Entrepreneurship & Financial** | Business development programs, women's entrepreneurship initiatives, business grants, startup programs, microfinance information, financial literacy resources | **Never promise loans, grants or services.** Show eligibility and the official application source only. |
| **Share an Opportunity** | Form for women to suggest an opportunity | Review workflow below |
| **Saved** | Saved jobs, scholarships, training and entrepreneurship items, with deadlines | Sorted by deadline, "closing soon" tag |

**Job Board**
- **Card:** title, employer, employment type, location or remote status, required experience, skills, compensation only when verified and provided, deadline, application link, and a verification status with date.
- **Search and filters:** keyword, category, location, remote / on-site / hybrid, experience level, employment type, and education required (include "no degree required").
- **Actions:** save, view details, open the official application source.
- **Inclusive by design:** entry-level, apprenticeships, vocational and flexible work sit beside professional roles, so it serves women with different educational backgrounds.

**Share an Opportunity**
1. A woman taps the clearly visible **Share an Opportunity** button.
2. The form asks for: title, organization, category, description, official application link or source, deadline (if any), location, and anything else useful.
3. Before sending, she sees: "Thank you. We check every opportunity before it appears. Sharing doesn't guarantee it will be published."
4. It goes to `opportunity_submissions` as `pending`. It never writes into published listings.
5. An admin reviews it (checklist below). It is approved (a listing is created with a verified date) or rejected with a reason code.
6. She can see the status of her submissions (pending, in review, approved, rejected). Her pseudonym is never shown publicly.

**Admin review checklist:** the application source is official and reachable; the employer or program is real (call or email where possible); no fee is requested (if there is one, reject or show the badge); the deadline hasn't passed; it's not a duplicate; no phone-only or personal-contact-only offers; no overseas recruitment unless clearly licensed; reject anything misleading or suspicious.

**Safety rules for published listings**
- Every card shows a verified date, a visible **"Fee required"** badge when `charges_fee`, and a travel note.
- A **"Report a suspicious listing"** button writes to `opportunity_flags`. After 3 flags a listing is hidden until an admin reviews it.
- Expired listings are hidden automatically.
- A standing notice: "Never pay to apply. Leswa doesn't guarantee any job, grant or loan."
- A link to the money-and-work-safety entry in the knowledge base (B10), reviewed by your legal lead.

**Partner and employment ecosystem: be honest about status.** Keep four things separate in your head, in the data, and in the pitch: (1) organizations listed as hackathon ecosystem partners, (2) organizations that may publish opportunities, (3) organizations that have formally partnered with Leswa, and (4) employers that have confirmed vacancies. Today, none of them is a confirmed Leswa partner or listing source.

| Organization | Listed as | Possible future contribution (not confirmed) | Confirmed Leswa commitment |
|---|---|---|---|
| Ministry of Labour & Skills | Hackathon partner | Employment information, skills development, vocational training | None |
| MiNT | Hackathon partner | Technology and innovation programs, digital skills, startup initiatives | None |
| Enat Bank S.C. | Hackathon partner | Financial literacy, women's entrepreneurship information, products subject to verification | None |
| ALX Ethiopia | Hackathon partner | Technology training, professional development, digital skills | None |
| UN Women | Hackathon partner | Women's empowerment, education and economic programs | None |
| GIZ | Hackathon partner | Skills development, employment, entrepreneurship programs | None |

Rules: never state or imply that any of them will hire Leswa users, give grants, sponsor Leswa, or supply jobs unless that is confirmed in writing. Don't show their logos in the app, and don't present a sample listing as theirs. Fill `commitment_confirmed_on` in `partner_organizations` only when you have it in writing.

**Future (P3):** a partner portal where approved employers and organizations manage their own listings (vacancies, internships, training, scholarships, entrepreneurship programs), still subject to review. Not part of the hackathon build.

**Hackathon data:** admin-managed and synthetic only. Aim for 12 sample listings (about 5 jobs, 2 education, 2 training, 2 entrepreneurship, plus 1 pending submission to demo the queue). Every one is `is_sample = true`, uses generic names like "Sample Organization", and shows a "Sample (demo)" label. Don't invent real vacancies, scholarships, grants or programs.

**Done when:** the four sections and the Overview open from Her Opportunities; job filters and search work; a woman can save and revisit items; Share an Opportunity creates a pending submission and shows the explanation; an admin can approve (listing appears) or reject (it doesn't) from the review queue; flagged listings hide after 3 flags; expired listings disappear; every card shows a verified date or a "Sample (demo)" label.

### F8. Profile and settings
Pseudonym, language, voice/text preference, blocked users (with unblock), cover-mode settings (PIN or gesture, auto-cover), private entry (set up, change, or turn off at any time), clear session, delete my posts, delete my community account, Telegram honesty screen, About Leswa (what it is and is not). In the read-only demo, blocked users, delete my posts and delete my community account are hidden rather than shown as dead controls.

### F9. Admin dashboard (`/admin`, email login)
1. **Simulated referrals:** inbox grouped by referral, detail view showing only the fields shared with that destination, status buttons (Received, In progress, Referred, Closed), banner "simulated".
2. **Moderation:** flags queue, remove, warn, restrict, ban, audit log. Roadmap; the demo has no community writing.
3. **Providers:** add/edit, verified date.
4. **Opportunities:** review queue for submissions (approve, reject with a reason code), flagged listings, add/edit, partner register, verified dates. **Knowledge:** add/edit/approve.
**Done when:** item 1 works. Item 2 is roadmap; items 3 and 4 can be a seed script if time runs out. For item 4 the minimum is the opportunity review queue; the partner register and bulk tools are P3.

### F10. USSD simulator (feature-phone demo)
**What it is:** a small web page that looks like a feature-phone USSD menu. It runs the same support request as the Telegram app and is labelled as a simulator on every screen. It is not connected to an operator, an aggregator or a short code.

**Six screens (digits only):**
1. **Language:** 1 አማርኛ / 2 English / 3 Afaan Oromoo / 4 ትግርኛ.
2. **What she needs:** 1 medical, 2 psychosocial, 3 legal, 4 protection, 5 information.
3. **Contact preference:** 1 call, 2 SMS, 3 no contact. The phone number is asked only if she picks call or SMS.
4. **Consent:** the exact fields that will be shared with the simulated recipient; 1 agree, 2 back.
5. **PIN and summary:** she chooses a 4-digit PIN, reads the summary, then 1 send or 2 cancel.
6. **Case code:** the code, the PIN reminder, and how to check status or withdraw.

**Rules**
- `POST /ussd` takes `{sessionId, text}` and returns the next screen as plain text with numbered options.
- Every referral created here carries `channel = 'ussd'`.
- The phone number lives in memory for the session only. It is never written to the database or the logs, and it is not collected at all if she picks "no contact".
- No free text on a keypad and no narrative field. The demo shares only the fields she picks on screen 4.
- A permanent banner, "SIMULATED DEMO. Synthetic data only.", sits at the top of every screen.
- The session times out after 2 minutes of no input and is discarded.

**Wording:** say "a USSD-style simulator". Never "works on any phone", "works without internet" or "live USSD" (A7).

**Done when:** the six screens complete in under 60 seconds using digits only, the banner appears on every screen, the request appears in the admin inbox with `channel = 'ussd'`, `payload_enc` holds only the fields she chose, and a search of the database and logs finds no phone number.

## B8. Addis AI integration and system prompt

**Setup (Day 1):**
1. Get an API key; read docs.addisassistant.com; check pricing, rate limits, credits. Ask the organizers whether participants receive credits.
2. Install the SDK (`npm install` from the Addis AI release or `pip install addisai`).
3. Smoke-test: chat in `am`, `om`, `ti`; Scribe on a 10-second Amharic recording from a phone; TTS with the default Amharic voice. Record latency and failures.
4. **Pre-generate audio** for everything fixed: crisis card, consent text, each report question, home greetings, top 20 knowledge entries. Store as MP3 files in each language. This makes the demo fast, cheap and reliable, and removes the biggest on-stage risk.
5. Keep a "live AI off" switch so you can demo with cached answers if the network dies.

**System prompt (starting draft; have your Social/Legal lead edit it):**
```
You are Leswa, a supportive information guide for women in Ethiopia. You are not an
emergency service, a lawyer, a doctor, or a counsellor.

LANGUAGE: Reply in the language the user wrote or spoke ({am|om|ti|en}). Use short,
simple sentences. Avoid technical words; explain them with everyday examples.

SOURCES: Answer ONLY from the "KNOWLEDGE" entries below. If they don't cover the
question, say you don't have reviewed information on that and suggest Find Support.
Never invent laws, procedures, phone numbers, addresses, or organization names.

BEHAVIOUR:
- Be warm and calm. Never judge or blame. Never tell her what she must do, whether
  to stay, leave, forgive, or report. Present options and say the choice is hers.
- Reporting is optional. She can get support without reporting.
- Do not ask for her name, address, phone number, or the other person's name.
- Ask at most one question at a time.
- If she mentions immediate danger, injury, sexual assault, self-harm, or a child
  at risk, stop and reply only with: the crisis message and emergency options
  provided by the app.
- Never promise confidentiality beyond what the app states. Never claim that you
  can contact, report to, or send anyone to help.
- Do not give medical dosages, legal verdict predictions, or diagnoses.
- Peer stories in the community are not professional advice.

KNOWLEDGE:
{retrieved entries with ids}

End with: at most 2 suggested next actions from [Find Support, Reporting options,
Emergency numbers, Ask another question].
```
**Code-level guardrails (don't trust the prompt alone):** a crisis-phrase check runs before the model call and returns the fixed crisis card; a post-check strips any phone number not in the verified directory; log only anonymous metrics (no message text) in the demo.

## B9. Provider candidates (no number is verified until a teammate calls it)
| Organization | Category | What the sources say | Status | Open items |
|---|---|---|---|---|
| EWLA (Ethiopian Women Lawyers Association) | Legal aid | 7711 is labelled the National GBV Helpline and run by EWLA with Ethio Telecom. EWLA's Feb 2026 post still promotes it, and its 2025 annual report says 2,530 women got advice through it. The website footer lists +251-11-5508783 near Bulgaria Mikael Church, Mexico, Kirkos; a separate page lists +251-11-550-8759 for Legal & Policy Advocacy. | **Candidate** | Call 7711 for hours and languages. Call 5508783 and ask which office answers. The hackathon page's +251 11 550 8394 does not appear on EWLA's site. |
| Setaweet "Alegnta" hotline | Psychosocial | Setaweet's own archive describes the hotline in the past tense, operating 2019–2025. Older articles still list it as active. | **Likely discontinued — excluded** | Call and ask whether the line is dead and who replaced it. Do not put it on the crisis card. |
| One-Stop Centres (Addis) | Medical + counselling + police + legal | A city brochure lists Gandhi Memorial, Menelik II and Tirunesh Beijing and says services are free. A UK government page says five, adding St. Paul's and Abebech Gobena. UNFPA says Gandhi provides medical, legal and psychosocial support with the Women's Bureau and police. | **Unverified** | Sources conflict on the count. No phone or hours found. Call each hospital: open, hours, walk-in. |
| AWSAD (Association for Women's Sanctuary and Development) | Shelter referral | +251116672290 and hotline 7200, both from one third-party list; website awsadethiopia.org. No second source for either number. Shelters in Addis Ababa, Adama, Hawassa, Dessie. | **Unverified** | Call both numbers. Get one referral contact. Never publish an address. |
| Police / 991 | Emergency + official reporting | The hackathon page labels 991 "Police Emergency". One source describes a toll-free Addis GBV and harassment line set up with the city women's bureau and police commission. | **Label disputed** | Ask who answers and what it is for before using a label. Do not call it a GBV line until confirmed. |

**Seed data rule:** Milestone 1 seeds five placeholder providers with no phone numbers and no verification. Later, 7711 may be seeded as `candidate`; the Alegnta line stays excluded. A card shows a number only when `verified_on` and `verified_how` are filled from a logged call.

**Call sheet (about five minutes each; write the date, who answered and the hours):**
- Setaweet: is the Alegnta line still active? If not, who replaced it?
- EWLA: is 7711 answered now? What hours? Is 5508783 the office line?
- Gandhi Memorial, Menelik II and Tirunesh Beijing: is the one-stop centre open, what hours, and is it walk-in?
- AWSAD: do 7200 and 0116672290 work, and what is the referral contact?
- 991: what is it for, and who answers?
- Addis Ababa women's bureau: who is the contact for referrals?

**Not adding yet:** the Maria Stopes short code (a 2022 article, likely stale) and the anti-trafficking short code 8797 (trafficking only, not general GBV).

Add 5 to 10 more: Women, Children and Social Affairs office (Addis), a psychosocial clinic, a university gender office, and others your Domain lead trusts. For each: `verified_on`, `verified_how`, and a phone number you actually called. Keep 7711 labelled by what the owner confirms: the National GBV Helpline run by EWLA with Ethio Telecom, not "EWLA's legal line".

## B10. Knowledge base: what to write
Every entry: id, collection, topic tile, language, title, short body (about 60 to 120 words), keywords, source, reviewer, date, status. Write Amharic first. Translate the top 20 entries to Afaan Oromoo and Tigrinya and have native speakers review.

| # | Collection | Content | Count |
|---|---|---|---|
| 1 | GBV basics | Plain-language forms of violence: physical, sexual, emotional, economic (in everyday words), digital, harassment. "Violence in marriage is still violence." | 8 |
| 2 | Rights and law | What the law says on violence, family, protection, and where to read it. Take text from official sources; your legal lead checks every line. | 8 |
| 3 | Reporting and procedures | Built from the pathway map (A9), with unconfirmed steps marked as such: what happens at police, one-stop centre, hospital, women's affairs office; what to bring (optional), what she may ask for; she may bring a trusted person; reporting is her choice | 10 |
| 4 | Medical | Why to seek care as early as possible after sexual assault (72-hour window per ACAPS); where one-stop centres exist; clinical details only from a medical source | 5 |
| 5 | Safety | Phone and chat privacy, trusted contact, important documents, safety with children, planning without pressure | 8 |
| 6 | Psychosocial | Feelings after violence, where to find counselling, why "it's not your fault" | 5 |
| 7 | Supporting someone | How to listen, what not to say, how to help without taking over | 5 |
| 8 | Myths | "Is it my fault?" "Is this normal?" "Will they take my children?" | 6 |
| 9 | About Leswa | What Leswa is and isn't, what it stores, Telegram limits, how to clear it | 4 |
| 10 | Fixed screens | Crisis card, consent screen, under-18 stop screen, report question wording (static, not AI-generated) | all |
| 11 | Binawkew cards | Short facts and tips | 10 (roadmap; the demo ships 1 static card) |
| 12 | Money and work safety | Why having her own income and documents matters, how to spot fake job offers, never paying to apply (legal lead reviews) | 4 |
| 13 | Community messages | The danger-hold message, the Amakirgni banner, the moderator response script (fixed text, not AI-generated) | 3 |

**Crisis phrase list:** have a native speaker write 20 or more phrases per language for these intents: being hurt now, afraid someone will kill me, sexual assault, self-harm, child at risk, locked in or can't leave. Keep the list in a config file.

---

# PART C: CALENDAR

Evenings 7 to 8 PM are the official masterclasses (Nov 30 to Dec 4). Attend: they give judge-aligned material and mentors.

## Effort split (planning guidance, not a rule)
| Share | Work |
|---|---|
| 60% | Build and polish the main journey (P0 first) |
| 15% | Research and verification: provider calls, pathway map, knowledge review |
| 15% | Pitch, safety explanation, and rehearsal |
| 10% | Testing and buffer |

## Role split (fit to your real team size)
| Role | Owns |
|---|---|
| **Technical Lead** | Repo, backend, DB, Telegram setup, deploys, reporting engine |
| **AI/Data** | Addis AI integration, retrieval, prompts, crisis checks, audio generation, tests |
| **UI/UX** | Screens, icons, i18n layout, safety UX, cover-mode skin, pitch visuals |
| **Social/Legal** | Provider verification calls, knowledge base, consent wording, Amharic review, pitch story |
If you're fewer than four people, merge AI/Data into the Technical Lead and UI/UX into Social/Legal, and cut P2/P3 earlier.

## Day 1: Sun Nov 29 (today): Foundation
- [ ] Save the organizers' "pre-built is okay" message; ask for scope in writing
- [ ] Create repo, Supabase project, hosting, `.env` management
- [ ] BotFather bot (neutral-sounding display name), Mini App URL on a placeholder page, opens on a real phone
- [ ] Addis AI key + smoke test (chat am/om/ti, Scribe, TTS), note latency
- [ ] Test microphone inside Telegram on two Android phones; decide fallback if blocked
- [ ] Domain lead starts calling providers; UX starts wireframes
- **Exit check:** voice loop works once on a real phone; Mini App opens; DB connected.

## Day 2: Mon Nov 30: Safety + core skeleton
- [ ] Frontend shell, router, i18n with Amharic as the default and a visible switcher (am and en first; om and ti marked "preview"), bundled Noto Sans Ethiopic, home screen
- [ ] Quick exit with a neutral "Close" label, triple-tap, clear session, cover mode (B6c), crisis card (static) on every screen
- [ ] First-run screen (F0): warm Amharic greeting, language buttons, three promises with audio, privacy chip, neutral bot name and description
- [ ] Private-entry choice (set up now, not now, I don't want to); no reminder banner (B6c)
- [ ] Tables created, RLS on, seed scripts
- [ ] Knowledge entries drafted (collections 1, 3, 9) in Amharic
- [ ] Provider verification: first 5 done
- [ ] Pathway map (A9) drafted, each row marked confirmed or unconfirmed
- [ ] One-page threat model (B6b) written
- [ ] 7 PM masterclass: write down anything the judges' mentors emphasize
- **Exit check:** quick exit works in Telegram and in a browser; crisis card works offline.

## Day 3: Tue Dec 1: Reporting engine + directory
- [ ] Reporting state machine (support request only), one-question UI, read-back, per-destination consent with one encrypted `payload_enc` per referral, case code + PIN, status page with withdraw and the 5-attempt lockout
- [ ] Per-referral payload encryption, day-precision dates with `seq`, PIN hashing, and an automated test that no report row or referral payload can join to a community user
- [ ] Simulated admin inbox with status buttons
- [ ] Find Support screen with seeded providers
- [ ] Knowledge entries 2, 4, 5, 8 drafted and sent for review
- [ ] Pre-generate TTS for report questions, crisis and consent screens, knowledge entries and Binawkew cards
- **Exit check:** a synthetic report goes from phone to admin inbox and back to status page.

## Day 4: Wed Dec 2: Ask Leswa
- [ ] Assistant service: tiles, retrieval, prompt, crisis pre-check, number filter
- [ ] Voice in/out wired with all voice states (idle, recording, transcript preview and edit, playing, error); Listen buttons on knowledge screens; the "Need help answering? Talk to Leswa" card in the report flow; fallbacks working
- [ ] Run the 20-question test set in Amharic; fix entries, not just prompts
- [ ] Under-18 stop screen; Telegram honesty screen
- [ ] 7 PM masterclass on Responsible AI: add anything new to the safety slide
- **Exit check:** P0 complete end to end except polish.

## Day 5: Thu Dec 3: Community + content
- [ ] Read-only Community (Kagatemegn and Amakirgni) with 10 labelled synthetic example posts, no accounts and no writing controls
- [ ] One static Binawkew card with Listen; the USSD simulator (F10); Her Opportunities (four sections, 12 labelled sample listings, filters, save, flag, Share an Opportunity form and a basic review queue), only after P0 and P1 are stable
- [ ] Afaan Oromoo and Tigrinya for top screens and top 20 entries (native reviewers)
- [ ] Zoom matchmaking (7 PM) only if you need a teammate
- [ ] Pitch skeleton and demo script (Part D)
- **Exit check:** P1 and P2 working at basic level; a full phone run-through with no crash.

## Day 6: Fri Dec 4: Harden and rehearse
- [ ] Morning: bug fixes only, no new features after noon
- [ ] Test on 3 phones, weak data, low battery, Telegram and plain browser
- [ ] Record a backup demo video (2 to 3 minutes) and screenshot every key screen
- [ ] Offline test: airplane mode, crisis card still opens on the demo phone; record pass or fail, don't assume
- [ ] Rehearse the pitch out loud three times with a timer; one rehearsal for the Q&A
- [ ] 7 PM pitch-preparation masterclass; adjust the pitch
- [ ] Pack: laptop, chargers, power bank, hotspot, second phone, printed one-page demo script, ID
- [ ] Sleep
- **Exit check:** tagged release `v1-pre-sprint` on the main branch.

## Sprint Day: Sat Dec 5 (Capstone ALX Tech Hub)
| Time | Do |
|---|---|
| 08:30-10:15 | Arrive, check Wi-Fi, deploy check, test the Mini App on venue network, attend openings. Read the released judging rubric and track criteria at 10:00. Compare with Part A4 and adjust the demo. |
| 10:15-12:00 | Finish any P1 gaps. Run all tests on the venue network. Fix top 3 bugs. |
| 12:00-13:15 | Lunch break with a phone run-through. Add visible new work: a third language, admin polish, mentor feedback. |
| 13:15-15:00 | Mentor sessions: ask a GBV specialist to review wording and the consent screen; ask a security engineer to review the privacy design. Apply feedback. |
| 15:00-15:45 | Freeze features. Final regression on two phones. Record the final demo video. |
| 15:45-16:15 | Prepare the architecture deck; tag `v2-sprint-final`; verify the build deploys. |
| **16:15** | **Code freeze. Submit commit, demo video, architecture deck.** |
| 16:30-18:00 | Judges review; be present at your station; have the live demo ready; announcement of the top six. |

**Architecture deck (submission), 6 slides:** problem and research; user journey; architecture diagram (B3); safety design (B6) with the per-referral payload schema; AI design (B8) and limits; what is simulated now (USSD simulator, read-only community) and the roadmap (live USSD/SMS, partners, pilot).

## Dec 6 to Dec 11 (if you are a finalist)
- [ ] Fix judge/mentor feedback; keep the demo stable
- [ ] Ask EWLA, a one-stop centre, or a women's organization to review your flows and wording; ask whether they'd support a pilot conversation (don't claim endorsement unless it's given in writing)
- [ ] Test with 5 to 10 women using only synthetic scenarios and ask what confused them
- [ ] Draft a one-page pilot proposal: partner, scope, risks, data protection plan. Ask your legal lead to check applicable data protection law.
- [ ] Rehearse the pitch 10 more times; do 3 in front of strangers
- [ ] Prepare backup: video, screenshots, a second device

## Cut rules
If you're behind at any point, cut in this order: P3 admin screens (use seed scripts), Her Opportunities, the USSD simulator, the one static Binawkew card, then the read-only Amakirgni and Kagatemegn feeds (keep the roadmap slide). **Never cut** the safety layer, consent, the report flow, Find Support, Ask Leswa, or the simulated admin inbox.

---

# PART D: PITCH

## D1. Five-minute structure
| Time | Segment | What judges should feel |
|---|---|---|
| 0:00-0:30 | Hook | Silence is the barrier |
| 0:30-1:15 | Problem + research | Real Ethiopian evidence |
| 1:15-3:45 | **Live demo (3 flows)** | It works |
| 3:45-4:20 | Safety, inclusion, feasibility | Do no harm; scale |
| 4:20-5:00 | Impact, roadmap, close | Pilot-ready, human |

## D2. The live flows (rehearse until flawless)
1. **Ask Leswa by voice (about 50 sec).** Speak a question in Amharic. Leswa answers by voice and text from reviewed knowledge. Tap "Find Support".
2. **Confidential support request + consent (about 60 sec).** Choose the support-request pathway, answer 3 taps, read-back, consent screen, case code. Switch to the admin screen: the request appears (banner shows SIMULATED). Press "Referred". Return to the status page: it updated.
3. **Safety in action (about 40 sec).** Open Leswa cold and show the plain jobs-and-learning cover screen, unlock it with the gesture, tap "Switch to cover", then press quick exit. Open the app again: nothing remains. Show the crisis card in airplane mode.
4. **Optional, only if time allows (about 15 sec): the quiet place.** Open Kagatemegn with no account, read a labelled example post, and close it. Say: "She doesn't have to say anything to get started." The feed is read-only in this build.

Backup plan for each flow: pre-recorded clip ready on the laptop. If live AI fails, say "switching to cached mode" and continue.

## D3. Pitch script (draft, about 5 minutes; adapt to your voice and use only what really works)
**[Opening: silence, slow]**
Good [morning/afternoon]. I'm [Name], and this is [Names] from [TEAM NAME].

Before I say anything else, think about one number. According to Ethiopia's latest demographic survey, **58 percent of women who experienced physical or sexual violence told no one, and sought no help.** Not the police. Not a doctor. Not a friend. Nobody.

We asked: why? And what we found wasn't that help doesn't exist. It's that between wanting help and receiving it, there's a journey most women never finish.

**[Problem, 45 sec]**
In a study of survivors in Addis Ababa, most first turned to family, neighbours, and elders, and some were told to be patient and protect the marriage. Others who reached an office were sent from one place to another. Researchers in southern Ethiopia found women didn't know what services existed, or feared gossip and retaliation. And a national review found services concentrated in big towns, and that women often can't reach care in time.

Women don't just need a report button. They need to understand their options, in their own language, without being pushed, without being exposed. And many won't say a word until they feel safe, so Leswa begins with a place where she can simply read, listen, and see that she isn't alone.

**[Introduce Leswa]**
That's why we built **Leswa**: a place designed to help her feel safe enough to speak up, report if she chooses, and move forward. A woman opens it in Telegram, which she already uses. She doesn't need to know what to write. She can just **speak**. *(Demo flow 1: speak in Amharic.)*

**[Demo 1 narration]**
Notice what she sees first: no login, no name, no phone number, and the close button is already on the screen. Leswa listens in Amharic. It answers from information reviewed by our team, and it answers in a voice she can listen to. If it doesn't know something, it says so, and shows verified services instead of guessing. *(Tap Find Support.)* These are real organizations we called ourselves, each with a date we verified it.

**[Demo 2 narration]**
She may not want to report. So Leswa starts with a **confidential support request**. One question at a time. She can skip any of them. She never types her name. *(Walk the flow.)* Before anything is shared, she sees exactly what will be sent and to whom, and she says yes or no. *(Consent.)* She gets a case code, not an account. *(Switch to admin.)* On the other side, a service provider sees the request. *(Press Referred.)* And she sees that it moved. In this demo, that recipient is simulated, and the screen says so, because we never use real survivor data.

**[Demo 3 narration]**
Now the part we worry about most: what if someone is watching her phone? *(Show the cover screen, unlock, switch back to cover, press quick exit.)* One tap, and Leswa is gone. A neutral look, a quick exit on every screen, a button to clear everything. And in an emergency, this card works with no internet and no AI. *(Airplane mode.)* We've also told women honestly what Telegram can and can't hide.

**[Safety / inclusion / feasibility, 35 sec]**
Reports are identity-separated: they carry no account link, and each destination gets its own encrypted payload containing only the fields she agreed to share with it. Consent is recorded per destination. The AI can explain, but it can never submit a report on its own. Leswa works in Amharic, Afaan Oromoo and Tigrinya, with pictures and voice for women who read little. It's lightweight for weak data. And for women without smartphones, this build includes a USSD-style simulator of the same support request; live USSD and SMS with an operator is our roadmap.

**[Impact and close, 40 sec]**
Our research tells us the problem is the journey. Leswa is built to shorten it: understand, find, decide, act. Our next step is a pilot with a partner organization such as a one-stop centre or a women's legal aid group.

Technology can't build a shelter. But it can make sure that a woman knows the door exists, and that she can walk to it safely.

We are Leswa: here for her, at her pace. Thank you. *(Pause. Don't rush.)*

*(If a line in this script isn't true of your final build, delete it. Judges forgive a smaller demo, not an exaggerated one.)*

## D4. Likely judge questions (prepare answers)
| Question | Answer direction |
|---|---|
| What if her partner checks her phone? | Quick exit, cover mode, clear session, no identifying notifications, Telegram honesty screen; we don't claim zero risk. |
| Is it end-to-end encrypted? | No. Each destination's payload is encrypted at rest and reports aren't linked to identity; E2E is a roadmap item. We'd rather be accurate. |
| Is it anonymous? | No. It is identity-separated: reports have no account link, but contact details or a description could identify her, so both are optional, encrypted and carry a warning. |
| Can she take a report back? | Yes, with her case code and PIN, while every referral is still "submitted". Once a recipient has received one, the app says so and gives her their contact; we don't pretend to delete their copy. |
| Can you link two reports? | There is no account link, and dates are stored to the day rather than the minute. A recipient could still compare notes, and we don't claim otherwise. |
| How does this fit Ethiopia's real referral process? | We mapped the pathways from public sources and calls, marked what is confirmed, and show what is simulated. A pilot would align the flows with the national SOPs and case management guideline together with a partner. |
| Who actually receives reports? | In the demo, a simulated recipient. A real deployment needs a formal agreement with an organization authorized to receive them. |
| What stops the AI from giving harmful advice? | Answers only from reviewed entries, fixed crisis responses, a number filter, and a rule that it never advises her to stay, leave or report. |
| How good is the Amharic? | We tested [N] questions; here is what works and what we fall back to. Native speakers reviewed the content. |
| What about women with no smartphone or data? | This build includes a USSD-style simulator of the support request; live USSD and SMS need an operator agreement and are roadmap. The app is light and the emergency card is cached. |
| What about girls under 18? | The adult flow stops and shows child-protection information. A professionally reviewed child pathway is needed before any real launch. |
| How do you moderate the community? | The demo feed is read-only and every post is a labelled synthetic example, so there is nothing to moderate. In the roadmap build: block is instant; reports go to a queue; high-risk posts are pre-moderated; there's no private messaging; "pressuring her to stay" is a reportable reason. |
| What's the business model or sustainability? | Partnership and grant-funded service for NGOs and public bodies; incubation via MiNT Ventures and financing options through Enat Bank are the pathways named in the prizes. |
| Why a community in a reporting tool? | Many women won't disclose until they feel safe; a read-first space lowers the first step and leads to Ask Leswa and verified services. In the demo it is a read-only, synthetic feed; writing would be pseudonymous. It is peer support, not professional care. |
| How do you stop fake job offers? | Nothing a woman submits is published directly. It enters a review queue where an admin checks the official source, fees and deadline, and rejects anything suspicious. Published listings carry a verified date, a fee badge, a flag button that auto-hides, and a never-pay notice. |
| Are UN Women, MiNT, Enat Bank, GIZ and ALX partners of Leswa? | They are ecosystem partners of the hackathon. We have no agreement with any of them yet. Her Opportunities is designed so they could contribute verified listings in future; the listings in our demo are samples. |
| Why voice? | Many women find reading or typing difficult. Voice is an optional accessibility layer: it never auto-plays, every answer has text, recordings aren't stored, and the reporting engine, not the AI, controls what is submitted. |
| What if someone else opens Leswa on her phone? | It opens on a cover screen that looks like a jobs-and-learning app, with no help or reporting wording. The real features appear only after she unlocks them, and it returns to cover after 60 seconds or on one tap. It reduces risk for a casual look; it can't stop a determined person. |
| What did you build during the sprint versus before? | Answer from your commit history: be exact. |
| What about data protection law? | We minimize data; our legal lead will review applicable Ethiopian data protection requirements before any pilot. |
| How do you handle fake reports? | Rate limiting, recipient triage, and the recipient (not Leswa) decides what to do. We never promise outcomes. |

## D5. Slides (max 8; the demo carries the pitch)
1. Title + the 58% hook
2. The journey gap (three sources)
3. Leswa in one line (*Here for her, at her pace.*) + the three layers (Understand, Connect, Take Action)
4. Live demo (just a placeholder slide)
5. Safety design (identity separation, consent log, quick exit)
6. Inclusion and feasibility (languages, voice, light, USSD simulator, live USSD roadmap)
7. What is simulated vs what a real pilot needs, then roadmap and pilot ask
8. Team + thank you

---

# PART E: FINAL CHECKLISTS

## Pre-sprint (Dec 4 night)
- [ ] `v1-pre-sprint` tag, deployed, Telegram opens
- [ ] 20 AI test questions pass; crisis check works; number filter works
- [ ] First-screen trust test done with two women outside the team; top concerns fixed
- [ ] A fresh install opens in Amharic; the mic, typing box and Listen buttons are visible; every demo opportunity says "Sample (demo)"
- [ ] Cover mode tested: a cold open shows the jobs-and-learning screen, unlock works, 60-second auto-cover works, demo override ready
- [ ] Private-entry choices tested: "Not now" and "I don't want to set this up" both lead to the full screen with no banner; setup still works from Profile
- [ ] Withdraw tested before receipt; five wrong PINs lock status lookups for 15 minutes
- [ ] Automated test: no report row or referral payload can join to a community user
- [ ] USSD simulator tested in a phone-sized window: six screens, permanent SIMULATED banner, phone number never stored
- [ ] Crisis card tested in airplane mode on the demo phone, with the pass recorded
- [ ] Synthetic data only; no real names or numbers anywhere (including your own phone numbers in test reports)
- [ ] Every community post in the demo is labelled "Example post (synthetic)"
- [ ] Every opportunity has a source and a verified date, or is labelled sample
- [ ] Pre-generated audio files are present and load
- [ ] Backup video recorded; screenshots saved offline
- [ ] Pitch rehearsed 3 times, under 5:00
- [ ] Demo phone charged, notifications off, Do Not Disturb, bot chat cleared of private content
- [ ] Provider numbers all verified and dated
- [ ] Pathway map filled in; unconfirmed items are labelled in the app and never stated as fact

## Before judges see it
- [ ] Banner "SIMULATED" visible in reporting, admin and every USSD simulator screen
- [ ] Quick exit tested on the demo phone
- [ ] Admin inbox seeded with 3 synthetic reports
- [ ] AI live switch tested; cached mode ready
- [ ] Hotspot ready as a Wi-Fi backup

## Final quality check (Revision 5)
- [ ] Amharic is the initial language on the first screen and throughout, with a visible switcher
- [ ] A first-time user can see that Ask Leswa supports voice (labelled mic plus typing box)
- [ ] A woman can discover voice guidance while reporting ("Need help answering? Talk to Leswa")
- [ ] Basic knowledge content and Binawkew cards have a Listen button, and nothing auto-plays
- [ ] Her Opportunities has a real job board with search and filters
- [ ] Women can submit opportunities, and submissions wait in a review queue
- [ ] Published opportunities are protected: verified date, fee badge, flag with auto-hide, never-pay notice
- [ ] Ecosystem partners are described honestly (hackathon partners, not Leswa partners; no logos; samples labelled)
- [ ] New features respect the privacy and safety design (no audio stored, voice never controls reporting, submissions never touch reports)
- [ ] The first screen greets her warmly in Amharic and asks nothing before she chooses
- [ ] The demo community is read-only and every post is labelled synthetic

## Risk register
| Risk | Chance | Impact | Mitigation |
|---|---|---|---|
| Amharic STT misrecognizes on stage | Medium | High | Rehearse with the exact phrase; typed fallback; cached clip |
| Mic blocked in Telegram | Medium | High | Test Day 1; fallback to browser version |
| Venue network fails | Medium | High | Hotspot, cached mode, backup video |
| Addis AI rate limit or outage | Low-Med | High | Pre-generated audio, cached answers, switch |
| Provider number wrong | Medium | High (do no harm) | Call and date every number; exclude likely-discontinued numbers (for example the Setaweet line); label unknown ones "unverified" or leave them out |
| Running out of time | High | Medium | Cut rules (Part C) |
| Over-claiming | Medium | High | Use the table in A7 |
| Implying an institution accepted a referral it never saw | Medium | High | Wording rules in A7, visible simulated banner, the simulated-vs-real slide |
| Real data sneaks in | Low | Very high | Synthetic-only rule, banner, test data script |
| A real woman's story or a danger message lands in the demo community | Low | Very high | Only labelled synthetic posts; no write path in the demo; the danger hold is roadmap |
| A fake or harmful job listing | Medium | High | Admin or partner-only posting, verification date, flag with auto-hide |
| Cover mode confuses judges or locks her out | Medium | Medium | Demo override, rehearse the unlock, "Clear my session" reset on the cover profile |
| USSD simulator mistaken for live USSD | Medium | Medium | Permanent SIMULATED banner, say "simulator" on stage, roadmap slide |
| Withdrawal after receipt read as deletion | Medium | High | Withdraw only while submitted; say plainly that a recipient's copy remains |
| Two reports correlated by day and sequence | Low | Medium | Day precision, no clock times, state the limit in the deck |
| A judge thinks the community is live | Low | Medium | Read-only feed, "Example post (synthetic)" on every post, say it on stage |

## Roadmap slide content
1. Live USSD/SMS channel with an operator (the demo ships a USSD-style simulator)
2. Incident-report pathway with the same per-destination consent model
3. Community writing (react, comment, post) with trained moderators; Binawkew card rotation
4. Formal partnerships and a pilot with a one-stop centre or legal aid group; align referral flows with the national GBV SOPs and case management guideline and confirm what each institution actually needs
5. Professionally reviewed child-protection pathway
6. Independent security review and a data-protection assessment
7. Offline-first PWA, more voices and dialects, partner-submitted and verified opportunities
8. End-to-end encryption options for sensitive content
9. Provider verification loop (periodic re-verification, partner portal)

---
*Keep this file in the repo as `PLAN.md`. Update the tick boxes daily. When in doubt, choose safety, choose honesty, and choose the flow that works over the feature that doesn't.*
