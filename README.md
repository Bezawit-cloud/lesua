# Lesua (ለሷ)

**Her pace. Her privacy. Her power.**

Lesua is a private support space for women in Ethiopia. It helps a woman understand her options, find support services, and send a support request only when she chooses to, with her consent for each recipient.

Lesua reaches women in two ways: a **Telegram Mini App** for smartphones, and a **keypad phone line (IVR)** for any phone with no app, no data and no Wi-Fi. **[▶ Try the Live IVR](https://leswa-ivr-r13s0g.freebuff.site/)**

Built for **Track 01: Reporting GBV & Accessing Support**, BRUH-ENAT Hackathon 2026 (theme: *"Her Safety, Our Innovation"*).

> **Honest status:** this is a working prototype. Support requests go to a **simulated recipient**. Nothing is connected to police, a hospital, a shelter or any agency. All data is synthetic.

---

## Try it

| What | Link |
|---|---|
| ☎ **Live IVR** (browser simulator, demo line 8091) | https://leswa-ivr-r13s0g.freebuff.site/ |
| **Live Telegram bot / Mini App** | https://t.me/[your_bot_username] |
| **GitHub repository** | https://github.com/Bezawit-cloud/lesua |
| **Technical documentation** | [add link here] |


**Quick demo (about 100 seconds):**
1. Open the Mini App in Amharic and point at the **Close** button.
2. Browse **Find Support** without calling anyone.
3. Start one request, skip the story, read back the exact fields, and tap consent.
4. Show the case code, then the same case in the simulated admin inbox and the status screen.
5. Start a new draft, tap **Close**, and show that it is cleared.

---

## 1. The problem

According to EDHS 2024–25 (as quoted in the track brief), 24% of women aged 15–49 have experienced physical violence and 8% sexual violence. Of those who experienced either, **58% neither sought help nor told anyone**.

The gap is the journey between wanting help and receiving it. A woman may not know what services exist, may fear being sent from office to office, may not understand what a report does, and may be asked to tell her whole story before getting any help.

**Lesua's answer:** she sees her options first, can browse services without starting a report, and sends a request only after reading exactly what would be shared with each recipient and tapping consent.

## 2. How a woman reaches Lesua

| Her situation | How she reaches Lesua | Status |
|---|---|---|
| Smartphone with data or Wi-Fi | Telegram Mini App, Amharic first, full feature set | Working prototype |
| Any keypad phone, no data, no Wi-Fi, no app | IVR voice line: keypad only, prompts read aloud | Browser simulator today; not yet a live phone number |

The same consent rules, privacy rules and synthetic-data rule apply on both.

## 3. How Lesua answers Track 01

| Track 01 requirement | What Lesua does | Status |
|---|---|---|
| Secure, confidential GBV reporting | A consent-based **support request**. Each recipient is a separate referral with its own consent record and its own AES-256-GCM encrypted payload. The report record has no user ID, no narrative and no contact column. She gets a case code and a private PIN, and can withdraw while the request is still "submitted". | Working, simulated recipient |
| Connect survivors to legal, health, psychosocial and protection services | **Find Support** directory (category, language, city). **Get Help & Report** hub with the crisis card. **IVR** menus for medical, legal and psychological support. A call number appears only when the record has a logged confirmation. | Directory and crisis card working; most listings not yet verified |
| AI assistant that guides where and how to seek help | **Ask Lesua**: typed or spoken questions, answered only from reviewed knowledge entries, with at most two next steps. Urgent, crisis, legal and number questions get fixed text and never reach the model. | Working; live Addis AI only when configured; knowledge entries are unreviewed drafts |
| *Not built yet* | Formal incident reporting, a real agency handoff, a live referral partner. | Roadmap |

---

## 4. Telegram Mini App

### First use and privacy
- No login, no name, no phone number, and no permission prompt on the first screen.
- Language first. **Amharic** is the default and **English** is complete. **Afaan Oromoo** and **Tigrinya** are previews with draft text.
- Three promises, each with a Listen button. Audio starts only when she taps it.
- **Private entry** is optional: a PIN plus a 4-second long press on the logo, or the long press only. A wrong PIN looks exactly like no PIN. There are no reminders.

### Cover mode
- Looks like an ordinary jobs-and-learning app, with sample content labelled "Sample (demo)".
- No Close button, no privacy chip and no help or safety wording on cover screens.
- Returns to cover after 60 seconds idle, or when the app goes to the background.

### Safety controls on full screens
- **Close** is a neutral quick exit. It stops audio and the microphone, clears the draft, the on-screen case code and session storage, then closes the Mini App. Triple tap on a non-text area and three Escape presses also work.
- **Clear my session** and **Reset app** are the strong actions and wipe all local data after one confirmation.
- A privacy sheet and a **Switch to cover** action are on every full screen.
- A Telegram honesty screen explains chat history, archiving and muting.

### Get Help & Report
1. **Submit a Report**: a confidential support request (one pathway only).
2. **Check reporting status**: case code and PIN.
3. **Get Immediate Help**: the crisis card with confirmed emergency numbers (**991** police, **907** ambulance, **7711** GBV helpline). No AI call.

### Support request, step by step
1. **Needs:** one or more of medical, psychosocial, legal, protection, police information. Each need goes to its own recipient.
2. **Optional details:** age group, language, contact way and time, short description. Every field can be skipped.
3. **Under 18:** the adult request stops, child-protection information is shown, and nothing is stored.
4. **Review:** a read-back of every answer, with the exact fields each recipient would receive.
5. **Consent:** one explicit tap per recipient. Nothing is pre-ticked. If consent is not given for every recipient, nothing is sent.
6. **PIN and recovery word:** only a hash of the recovery word is stored.
7. **Result:** a case code with a plain explanation.

**Status and withdraw:** case code and PIN show each referral's status. Withdraw works only while every referral is still "submitted". Five wrong PINs lock status and withdraw for 15 minutes (counter in memory, no IP stored).

### Other features
- **Find Support:** filters by category, service language and city. Phone numbers and Call buttons appear only for verified providers. Shelters never show an address.
- **Ask Lesua:** typed or voice, answers only from reviewed entries, no recordings stored.
- **Community (synthetic):** Kagatemegn (experiences) and Amakirgni (questions), pseudonymous demo identity, report/hide/block, no private messages.
- **Her Opportunities (synthetic):** sample listings with deadlines, "Not yet verified" labels and a standing "Never pay to apply" notice. Hidden after three reports.
- **Binawkew:** short story cards about women's courage, labelled drafts, with content warnings on sensitive stories.
- **Admin console** (`/admin`, email login): simulated referral inbox, community flags, opportunity review queue. Every admin action writes an audit row.

---

## 5. IVR phone line (`leswa-ivr`)

**▶ [Try the Live IVR](https://leswa-ivr-r13s0g.freebuff.site/)** (browser simulator, demo line 8091)

A smartphone, data and Wi-Fi are not guaranteed. With the IVR, a woman can call from any keypad phone and hear the menu in Amharic, Afaan Oromoo, Tigrinya or English. No app, no account, no internet.

| Key | Option |
|---|---|
| 1 | Emergency numbers |
| 2 | Medical support request |
| 3 | Legal support request |
| 4 | Psychological support request |
| 5 | Check request progress (6-digit reference code, then 4-digit access code) |
| 6 | Information topics 1 to 8 |
| 7 | Hear the menu again |
| 9 / 0 | Back / repeat |

**How a request works.** She chooses when and how to be contacted (call, SMS, or no follow-up). The line reads a summary of exactly what will be shared. **Nothing is sent until she presses 1 at the consent step.** No voicemail is left. She receives a reference code and an access code, and needs both to check progress or withdraw.

**Status**
- **Built:** keypad flow, prompts in four languages, summary and consent step, progress checks, withdrawal.
- **Running today:** as a browser simulator on demo line 8091.
- **Not yet connected:** a live phone number, a telephony provider, native-speaker recordings. Prompts are drafts pending review.

Flow: `leswa-ivr/src/core/flow.js` · Prompts: `leswa-ivr/src/i18n/prompts.js` · See `leswa-ivr/README.md`.

### Including women with disabilities

The IVR is the most accessible path Lesua has, because it needs no screen, no touch-typing and no reading. We are honest about what works today and what is still a gap.

| Need | What helps today | Gap / next step |
|---|---|---|
| **Blind or low vision** | The IVR is keypad plus spoken prompts, so no screen is needed. In the Mini App, body text is at least 16px, every answer has a Listen button, and keyboard and contrast were tested. | Formal screen-reader testing (TalkBack, VoiceOver) is still outstanding. |
| **Deaf or hard of hearing** | Every spoken answer in the Mini App also has a text version. The IVR simulator shows each prompt as text. She can choose SMS or no phone call for follow-up. | A voice-only line is a real barrier. Planned: a text-first path for the line (SMS request flow) and a partner for relay support. |
| **Speech difficulty** | The IVR needs only the keypad, never speech. In the Mini App, voice input is optional and typing is always offered. | None known. Needs testing with users. |
| **Limited hand movement** | 48px tap targets. Large keypad keys in the simulator. The 4-second long press for private entry is optional and can be skipped. | Planned: a PIN-only private entry option for women who cannot long-press. |
| **Cognitive or low literacy** | Voice-first, one short choice at a time. Key 0 repeats, key 9 goes back, key 7 replays the menu. Nothing autoplays and nothing is rushed. | Planned: slower speech option and plainer-language review of prompts. |
| **Hard to travel to an office** | She can ask for medical, legal or psychological support by phone, from home, and choose when and how she is contacted. | Needs providers who can serve her at home or remotely. |

**What we have not done yet:** Lesua has not yet been tested with women with disabilities, and no accessibility audit has been done. Before any pilot we plan to test the IVR and Mini App with disability organisations and women who use them, and to add an accessibility filter to the Find Support directory so providers can state whether they are physically and communication accessible.

---

## 6. How Lesua is built and secured

Safety is our first design rule. If a woman does not feel safe in the first seconds, she never uses the rest of the app. This section explains how the system is controlled and how security is built in.

### 6.1 Design principles

| Principle | What Lesua does |
|---|---|
| Survivor-centred | She chooses each step. Every question can be skipped. Nothing is asked before she chooses. |
| Privacy and confidentiality | Minimal fields. Report records have no user ID. Per-recipient encryption. Dates stored to the day. |
| Do no harm | No auto-send, no reminders, no pressure to report, no real data in the prototype. |
| Responsible AI | Answers only from reviewed information. The AI cannot submit, call, or choose a recipient. |
| Accessibility and inclusion | Amharic first, keypad-only IVR, 48px tap targets, no sideways scroll at 360px. |

### 6.2 Architecture at a glance

```
 Telegram Mini App ─┐                      ┌─────────────────────────────┐
 (React + Vite)     ├──►  Hono API  ──────►│ PostgreSQL                  │
 IVR line           ─┘   (TypeScript)      │  • reports / referrals /    │
                         • validation      │    consents  (NO user id)   │
                         • rate limits     │  • providers, knowledge     │
                         • safety guards   │  • community (separate)     │
                         • log redaction   │  • audit_log                │
                              │            └─────────────────────────────┘
                              ▼
                     Addis AI (server-side only,
                     key never reaches the browser)

 Admin console (/admin) ── separate login + separate signed cookie ──► same API
```

Report data and community data live in separate tables and are never joined. Automated tests enforce that in both directions.

### 6.3 Who can do what (access control)

| Actor | How she or it is identified | What it can do | What it cannot do |
|---|---|---|---|
| **Woman using Lesua** | No account. For a request she holds a **case code + PIN** (IVR: reference code + access code). | Submit, check status, withdraw (only while "submitted"). | See anyone else's request. No one can look her up by name. |
| **Community device** | A random device token. The server stores only an **HMAC** of it. | Post, comment, delete own content, report. | Read any report data. Post phone numbers, links or crisis text. |
| **Admin** | Email + **bcrypt** password hash, then a **signed httpOnly cookie** (separate from every other session). | Review the simulated inbox, community flags and opportunity queue. | Act without leaving an **audit_log** row. See fields the woman did not consent to share. |
| **AI assistant** | Server-side adapter only. | Restate reviewed knowledge entries. | Submit, call, report, pick a recipient, write to the database, or state an unverified phone number. |
| **Providers** | None yet (simulated recipient only). | Nothing in this prototype. | Everything. No real agency is connected. |

### 6.4 How a request is protected, step by step

1. **Consent first.** She taps consent once per recipient. Nothing is pre-ticked. The `fields_consented` list must exactly match the fields sent to that recipient, or nothing is written at all.
2. **Split by recipient.** Each recipient gets its own referral row, its own consent record, and its own **AES-256-GCM** payload with a fresh random nonce.
3. **Identity-separated storage.** The report has no user ID, no narrative column and no contact column. Report routes never read a session.
4. **Minimal dates.** Dates are stored to the day. Order is kept by a sequence number, not a timestamp.
5. **Decrypt only what was shared.** When an admin opens a referral, only the fields she agreed to share are decrypted.
6. **Withdraw rules.** She can withdraw only while every referral is still "submitted". After a recipient has it, the app refuses and shows that provider's public contact. Rows are never deleted.

### 6.5 Security controls

| Area | Control |
|---|---|
| **Encryption** | AES-256-GCM per referral, fresh nonce each time. Key from environment only (`REPORT_ENC_KEY`). |
| **PINs** | Private-entry PIN: salted **PBKDF2-SHA-256** hash on the device only (WebCrypto), no server copy, no recovery. Recovery word: only its hash is stored. |
| **Brute force** | Five wrong status PINs lock status and withdraw for **15 minutes**. The counter is in memory, keyed on the case code only. No IP address is stored. |
| **Rate limiting** | In-memory limits on `/reports/*`, assistant, STT/TTS and community writes. They store no client identifier. |
| **Logging** | Logs keep only method, path, status and duration. No message text, transcripts, audio, IPs, phone numbers or keys. |
| **Secrets** | All config via environment. `.env` is git-ignored. The AI key is never prefixed `VITE_` and never sent to the browser. Production start-up **refuses development keys and development admin credentials**. |
| **Admin** | Separate signed httpOnly cookie. Every read and status change writes an `audit_log` row. |
| **Under-18 stop** | The adult request stops, child-protection information is shown, nothing is stored. |
| **Data minimisation** | No evidence uploads, no photos, no precise location, no real survivor data. |
| **Device safety** | Cover mode, neutral **Close**, 60-second idle return, Clear my session, Reset app. |
| **Provider numbers** | A phone number is shown only when the record has both `verified_on` and `verified_how`. The API blanks unverified numbers before they reach the browser. Shelters never show an address. |
| **Community** | Writes reject phone numbers, links and email-style contact details. Crisis phrases are held, not published. Three reports hide an opportunity listing. |

### 6.6 Threats we designed for

| Risk | How Lesua responds |
|---|---|
| Someone checks her shared phone | Mini App lives inside Telegram (no home-screen icon), cover mode, neutral Close, IVR leaves no voicemail or unsolicited SMS. |
| Someone watches her screen | Cover screen has no safety wording. Return to cover after 60 seconds idle or when backgrounded. |
| Database is leaked | Reports have no user ID or narrative. Each referral payload is encrypted separately. |
| An admin looks too closely | Only consented fields are decrypted. Every action is audit-logged. |
| Someone guesses a PIN | Five tries, then a 15-minute lockout. |
| The AI invents a number or a law | Numbers are filtered through the verified directory. Legal-claim guard replaces risky answers. Urgent topics skip the model. |
| Fake jobs or scams | Standing "never pay to apply" notice, "Not yet verified" labels, admin checklist, three-flag auto-hide. |
| Harassment in the community | Report, hide, block, admin Warn / Restrict / Remove, no private messages. |
| Logs leak information | Log redaction is tested. Nothing sensitive is written. |

### 6.7 Honest limits

- Telegram keeps chat history and the account; **Close does not remove them**.
- Browser history, screenshots, notifications and server records are outside what Close can clear.
- Cover mode is a speed bump for a casual look, not protection against someone who insists.
- A free-text description or contact detail can still identify her. The design is **identity-separated, not anonymous**.
- The simulated recipient is not a real agency. A real pilot needs a formal partner, key management and a security review.
- End-to-end encryption is roadmap, not built.

**Data rule:** only fictional or anonymised synthetic data. No real survivor information is collected, uploaded or processed.

## 7. How the AI is controlled

Ask Lesua is a **guarded retrieval assistant**, not a free-chatting bot. Every message passes the same checks in the same order:

1. **Crisis phrases** (English and Amharic list): fixed crisis card, **no model call**.
2. **Emergency or medical terms**: fixed urgent-help answer, no model call.
3. **Legal, custody, divorce terms**: fixed legal-information answer, no model call.
4. **Phone number, shelter, hotline, address questions**: fixed answer, no model call.
5. **Retrieval:** reviewed knowledge entries are ranked by keyword overlap with a minimum score. The top three go to the model.
6. **Prompt hard rules:** the model may only restate the entries. It may not add steps, laws, medical advice or contact details, and answers in a few short sentences.
7. **Output guards:** a sentence with an unverified phone number is removed whole. An answer that introduces legal terms not in the entries is replaced by the no-match fallback.
8. **No match:** "I don't have reviewed information on that", with a pointer to Find Support.

**Also:** English answers use the seeded entry text directly (no model or translation call). Draft knowledge is labelled **"Draft content, not yet reviewed"**, and production retrieval defaults to approved entries only. Live Addis AI runs only when `LIVE_AI=true` and a server key exists; default is mock. Interface translations were drafted at build time and are marked pending review. Nothing autoplays, and every spoken answer has a text version.

## 8. Languages, access and offline

- Amharic default; English complete; Afaan Oromoo and Tigrinya are labelled previews.
- Bundled Noto Sans Ethiopic. 16px body text, 14px captions, 48px tap targets.
- **Offline is limited:** after one visit, only the crisis card opens from cache.
- Real Android and iOS Telegram device tests are still outstanding.

---

## 9. Tech stack and layout

| Part | Tech |
|---|---|
| `apps/web` | React, Vite, Tailwind (Telegram Mini App, service worker) |
| `apps/api` | Node, TypeScript, Hono; mock and live Addis AI adapters |
| Database | PostgreSQL (plain SQL migrations); PGlite for tests |
| IVR | `leswa-ivr` (keypad flow + browser simulator) |
| Tests | Vitest (api, web), Playwright (end to end) |

```
apps/
  api/          Hono API, AI adapters, static hosting
  web/          React safety shell, cover mode, directory, i18n
db/
  migrations/   plain SQL
  seed.sql      synthetic data only
  providers.verified.json   verified provider list (empty by default)
leswa-ivr/      IVR flow, prompts, browser simulator
config/         crisis, emergency, legal and number keyword lists
docs/           runbook, research library, Binawkew notes, knowledge review list
scripts/        migrate, seed, provider loader, schema check, audio, smoke test
e2e/            Playwright tests
```

## 10. Run it locally

**Requirements:** Node.js 20.19+, npm 10+, Docker with Compose (for local Postgres).

```bash
cp .env.example .env
npm install
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

- Web: http://127.0.0.1:5173
- API: http://127.0.0.1:8787/health
- Demo (full app, skips onboarding): `http://localhost:4180/?demo=full`
- Add `-- --tunnel` to `npm run dev` to expose the web server through cloudflared, and set `TUNNEL_HOST` in `.env`.

**No Docker?** `npm run db:check` validates the schema and seed with in-memory PGlite (a schema check, not a replacement for the real database).

**Demo deep links:** `?demo=full` (full home), `?crisis=1` (crisis card, full mode only), `?screen=under18` / `?screen=telegram` (static screens).

### Useful scripts

| Command | What it does |
|---|---|
| `npm run dev` | DB + api + web |
| `npm run db:migrate` / `db:seed` | Apply migrations / insert synthetic data |
| `npm run db:load-providers` | Load `db/providers.verified.json` (refuses unverified phones) |
| `npm run build` / `npm start` | Build, then serve API + web from one process |
| `npm test` | Vitest, api then web (never calls live AI) |
| `npm run test:assistant` | 49-question routing and guardrail runner (mock) |
| `npm run test:e2e` | Playwright against the production preview |
| `npm run smoke:addis` | Live smoke test; skips cleanly with no key |
| `npm run typecheck` | TypeScript, no emit |

For Playwright, run `npx playwright install chromium` once (use `--with-deps` on Linux; needs sudo).

### Environment (see `.env.example`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `AI_PROVIDER` / `LIVE_AI` / `ADDIS_API_KEY` | `mock` by default; live AI only when all three are set. Key is backend-only, never `VITE_`-prefixed. |
| `ALLOW_DRAFT_KNOWLEDGE` | `true` in dev, `false` in production |
| `ENCRYPTION_KEY` / `REPORT_ENC_KEY` | Encryption keys; `.env.example` values are public dev keys only |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD_HASH` / `ADMIN_SESSION_SECRET` | Admin login (dev values only in `.env.example`; do not share) |
| `VITE_QUICK_EXIT_URL` | Neutral site for quick exit outside Telegram (set before `npm run build`) |

### Adding verified providers

`db/providers.verified.json` ships as `[]`. Each entry needs `name`, `category`, `languages`, `city`, and, to show a phone number, both `verified_on` (YYYY-MM-DD) and `verified_how` (call, date, who you spoke to). The loader refuses any entry with a phone but no verification, and any `crisis_card: true` entry that is not verified. **Do not add a number until a teammate has called it.**

---

## 11. Judging criteria: where to look

| Criterion | What we show | What we claim (and don't) |
|---|---|---|
| Safety, privacy & do no harm (30%) | Close, cover mode, per-recipient consent, per-recipient encryption, PIN lockout, under-18 stop | "Designed to feel safe." Not "safe" or "anonymous." |
| Impact & relevance (25%) | One scenario: find support, then send a request, then check status | A prototype for one pathway, not a service in operation |
| Feasibility & inclusion (25%) | Amharic-first screens, keypad IVR, 360px layout, cached crisis card | Offline limited to the crisis card; previews are marked |
| Innovation & technical execution (20%) | Consent → simulated inbox → case status loop; urgent routing without a model call, tested | A working loop with a simulated recipient, not a live referral |

## 12. Roadmap and what is not built

- **Incident reporting** pathway (roadmap only).
- **A real referral partner:** signed agreement, named operator, minimal data sharing, auditable handling.
- **Verified numbers:** each confirmed by a call before it is shown as callable.
- **Review:** native-speaker review of Amharic, Afaan Oromoo and Tigrinya; legal and safeguarding review of knowledge entries.
- **Live telephone line:** telephony provider, native-speaker prompts, confirmed emergency numbers.
- **Pilot:** one-stop centres and a civil-society network, with retention, key management and abuse handling agreed first.
- **End-to-end encryption** and a **security review** before any real data is handled.

## 13. Team

**Team LESUA** · `BE-2026-TEAM-[XXXX]`

Bezawit Assefa · Selenat Gashaw · Addis Legesse · Rediet Weret · Ruhama Beshada

| Role | Name | Owns |
|---|---|---|
| Technical lead | [name] | `apps/web`, `apps/api`, deployment |
| AI / data | [name] | Ask Lesua pipeline, retrieval, Addis adapter, guardrails, translation drafts |
| UI/UX | [name] | Trauma-informed journeys, quick exit, cover mode, accessibility |
| Social / legal | [name] | GBV protocol checks, referral accuracy, crisis-card wording, knowledge review, storytelling |

---

*All data in this repository is synthetic. Lesua does not replace emergency services. In danger, call **991** (police) or **907** (ambulance).*
