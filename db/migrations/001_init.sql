-- Lesua B4 schema, transcribed from plan.md Revision 10.
-- Plain SQL. Applied once by scripts/migrate.ts in filename order.
-- Community identity (the ONLY place a Telegram link exists; never joined to reports)
create table users (
  id uuid primary key default gen_random_uuid(),
  tg_hash text unique not null,          -- HMAC(telegram_id, SERVER_SECRET), not the raw ID
  pseudonym text not null,               -- 'Lesua Sister 102'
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
