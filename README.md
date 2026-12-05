# Lesua

A Telegram Mini App for confidential GBV support in Ethiopia. This repository is at **Milestone 4B: Ask Lesua**, the grounded assistant built on the Milestone 4A Addis adapter. Live AI is implemented but untested until a key exists; the app runs in mock mode by default. The knowledge entries are unreviewed drafts, and the incident-report pathway remains roadmap only.

Plan: [`plan.md`](./plan.md) (Revision 10).

## What exists now

- `apps/web` — React + Vite + Tailwind, Amharic by default, language switcher (am, en, om preview, ti preview), bundled Noto Sans Ethiopic.
- First-run flow: warm greeting, language choice, three promises with stubbed audio buttons, private-entry choice, one-time Telegram note, then home.
- Cover mode: an ordinary jobs-and-learning screen with sample content labelled “Sample (demo)”. No safety controls appear on it. A long-press on the logo opens the PIN sheet; a wrong PIN closes silently and looks exactly like no PIN.
- Safety layer on full screens: neutral **Close** quick exit, triple-tap on non-text areas, three Escape presses, a privacy chip, **Switch to cover**, and **Clear my session** with a one-tap confirmation.
- Static crisis card reachable in one tap. It makes no AI call and is cached by a service worker so it opens offline. Numbers come only from providers marked `crisis_card = true` that also have `verified_on` and `verified_how`; until one exists the card shows the honest “numbers not yet verified” text.
- Find Support directory: category and service-language filters, Amharic by default. A phone number and a Call button appear only for a provider with both `verified_on` and `verified_how`. Unverified providers show “Not yet verified” and no number. Shelters never show an address, only “ask about referral”. The simulated referral recipient is never listed.
- Ask Lesua assistant: six topic tiles, voice and typed questions, a transcript preview, answers shown as text first with a manual Listen button, and at most two next actions. Crisis phrases are matched before any model call. Answers built from draft knowledge show **Draft content, not yet reviewed**.
- USSD-style simulator at `/ussd-sim`: six feature-phone screens, digits only, in-memory sessions, and `channel = 'ussd'` referrals. It is a simulator only, not a live USSD service or operator integration. The link appears on the full home, never on the cover screen.
- Synthetic community: Kagatemegn experiences and Amakirgni questions with example replies, demo posting/commenting, own-content delete, device-local hide/block, report reasons and an admin flags queue. There is no account or login; each browser gets a pseudonymous demo identity. Every post and reply is visibly labelled as synthetic.
- Binawkew: one static home story card, a list of eight short story cards, detail views with a separately labelled motivation line, content-warning gates for Bogaletch/Jaha/Pelicot, and the manual Listen fallback. All cards are drafts with no rotation or timers.
- Her Opportunities (browse side): twelve synthetic sample listings, overview tiles, job-board filters, device-only saved listings, a fee badge, a standing “never pay to apply” notice, and three-flags-then-hidden reporting. No partner listings and no partner names in the UI.
- Static under-18 stop and Telegram honesty screens.
- `apps/api` — Node + TypeScript + Hono, `GET /health`, mock and live Addis AI adapters, static serving of the built web app, and the Milestone 3A support-request backend:
  - `POST /reports/submit`, `POST /reports/status`, `POST /reports/withdraw`
  - in-memory `POST /reports/draft` and `PATCH /reports/:draft`
  - `GET /providers?category=&lang=&crisis_card=1`
  - `POST /assistant/message` (grounded answer, crisis card or no-match fallback)
  - `POST /ussd` and `GET /ussd-sim` (six-screen USSD-style simulator; synthetic only)
  - `GET /posts?type=&lang=`, `POST /posts`, `POST /posts/:id/comments`, `DELETE /posts/:id`, `DELETE /comments/:id` and `POST /flags` (pseudonymous demo community)
  - `GET /cards/current` and `GET /cards?lang=` (read-only Binawkew story cards)
  - `GET /opportunities?category=&q=&location=&remote=&experience=&employment_type=&education=&lang=`, `GET /opportunities/:id` and `POST /opportunities/flag` (read-only browse plus anonymous flagging)
  - `POST /opportunity-submissions` and `GET /opportunity-submissions/status?ids=` (anonymous submission and status-only lookup)
  - `GET /admin/opportunity-submissions`, `POST /admin/opportunity-submissions/:id/approve`, `POST /admin/opportunity-submissions/:id/reject`, `GET /admin/opportunities/flagged`, `POST /admin/opportunities/:id/restore` and `POST /admin/opportunities/:id/hide` (admin review queue behind the admin session)
  - `POST /stt` (audio in, text out), `POST /tts` (text in, audio out), `GET /api/ai/status`
  - admin login, simulated-referral inbox and community flags under `/admin`, with an `audit_log` row for every admin action
  - per-referral AES-256-GCM payloads, PIN lockout, and in-memory rate limiting
- `db/migrations/001_init.sql`, `002_provider_crisis_card.sql`, `003_community_content.sql`, `004_binawkew.sql`, `005_opportunities.sql` and `006_opportunity_submissions.sql` — the B4 schema, crisis-card flag, bilingual community content, open-flag deduplication, Binawkew card fields, bilingual opportunity fields and the submission language/indexes.
- `db/seed.sql` — six providers (five placeholders plus one `Simulated Recipient (demo)`), all with no phone number and no verification, three synthetic reports, fifty unreviewed starter knowledge entries (twenty-five Amharic, twenty-five English), a synthetic community of ten posts, eight replies and six example members, sixteen Binawkew story rows plus twenty motivation rows, twelve synthetic Her Opportunities listings, six hackathon partners with `relationship_with_leswa = 'none'`, and one pending synthetic opportunity submission with `submitted_by = NULL`.
- `db/providers.verified.json` — the verified provider list. It ships empty; `npm run db:load-providers` upserts it.
- `config/crisis-phrases.json` — placeholder English and Amharic crisis phrases, marked for native-speaker review. Matching happens before retrieval or the model.
- `config/emergency-keywords.json` — English and Amharic emergency/medical terms. A match returns the fixed urgent-help answer without a model call.
- `config/legal-keywords.json` — legal, custody, divorce and law questions. A match returns the fixed legal-information answer without a model call.
- `config/number-keywords.json` — phone-number, shelter, hotline and address questions. A match returns the fixed number-request answer without a model call.
- `docs/KNOWLEDGE_TODO.md` — native-speaker, legal and safeguarding review needs for every starter entry.
- `docs/RESEARCH_LIBRARY.md` and `docs/RESEARCH_EVIDENCE_TEMPLATE.csv` — the central GBV research index, priority sources, Drive structure and evidence-database fields.
- `tests/assistant-questions.json` — twenty Amharic and English demo questions with their expected routing.
- `scripts/` — migrations, seed, verified-provider loader, schema check, audio pre-generation, live smoke test and a dev launcher.
- Tests: Vitest for api and web, Playwright for the browser against the production preview.

No real survivor data, no real provider phone numbers, and no live AI calls are used anywhere in this milestone.

## Prerequisites

- Node.js 20.19+ (tested on 24)
- npm 10+
- Docker with Compose (for local Postgres)

## First run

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

`npm run dev` starts the database if Docker is available, applies migrations and the seed, then starts api and web. Add `-- --tunnel` to start a cloudflared tunnel to the web dev server:

```bash
npm run dev -- --tunnel
```

Set `TUNNEL_HOST` in `.env` to the hostname cloudflared prints. It is added to Vite's `server.allowedHosts`; without it, Vite rejects the tunnel host.

## Without Docker

`npm run db:migrate` and `npm run db:seed` need a reachable `DATABASE_URL`. If Docker is not available in your environment, validate the SQL itself with:

```bash
npm run db:check
```

That applies the migration and seed to an in-memory PGlite (Postgres in WASM) and checks the row counts. It is a schema check, not a substitute for the real database.

## Safety-shell behaviour

- **Quick exit** clears the draft, the on-screen case code, in-memory state and `sessionStorage`, then closes the Mini App (`Telegram.WebApp.close()`) or replaces the page with `VITE_QUICK_EXIT_URL`. It **keeps** the language and `private_entry`, so the next open still shows the cover.
- **Clear my session** and **Reset app** are the strong actions. They wipe `localStorage` and `sessionStorage`, including the language choice and the private-entry PIN.
- Quick exit does not remove Telegram chat history, browser history, notifications, screenshots, network logs or server records. The Telegram screen and the crisis card say so.
- Private entry stores a salted PBKDF2-SHA-256 hash of a 4–6 digit PIN on the device only, through WebCrypto. There is no server copy and no recovery.
- Full screens return to the cover after 60 seconds idle or when the app goes to the background.
- The cover screen has no quick exit, privacy chip or “Switch to cover” control. It has the language switcher and **Reset app** only.

### Demo deep links

- `?demo=full` — skip onboarding and cover; open the full home.
- `?crisis=1` — open the crisis card, honoured only in full mode or `?demo=full`, never from the cover.
- `?screen=under18` / `?screen=telegram` — open the static screens after onboarding.

## Reporting backend (Milestone 3A)

- **Support request only.** `POST /reports/submit` accepts `pathway: "support_request"`. An incident report is rejected because it is roadmap only and nothing collects it.
- **Identity-separated.** `reports` has no `user_id`, no narrative and no contact column. Report routes never read a session. Each destination gets its own referral row, its own AES-256-GCM `payload_enc` with a fresh nonce, and its own consent row.
- **Consent per destination.** `fields_consented` must exactly equal the keys of that destination's `fields`, or nothing is written.
- **Under 18.** The request is stopped with `UNDER_18_STOP` and nothing is stored.
- **Status and withdraw.** `POST /reports/status` and `POST /reports/withdraw` need the case code and PIN. Withdraw succeeds only while every referral is still `submitted`. Once a recipient has it, the response refuses and returns that provider's public contact; rows are never deleted.
- **PIN lockout.** Five wrong PINs for one case code lock status and withdraw for 15 minutes. The counter is in memory, keyed only by the case code; no IP is stored. A correct PIN resets it.
- **Drafts.** `POST /reports/draft` and `PATCH /reports/:draft` keep short-lived drafts in memory only.
- **Directory.** `GET /providers?category=&lang=` reads active providers.
- **Admin.** `/admin/login` uses `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH`, sets a signed httpOnly cookie separate from the community session, and guards the simulated-referral inbox. Reads and status changes write `audit_log`. The detail route decrypts only the fields in that referral's `fields_shared`.
- **Dates.** Report, referral, consent, status and audit tables use `date`; ordering uses `seq`.
- **Wording.** In the demo a request is “sent to a simulated recipient”. It is never “reported to the police”, and the UI says “identity-separated”, never “anonymous”.
- **Rate limiting.** `/reports/*` and the USSD-ready endpoints have an in-memory limiter that stores no client identifier.

## Find Support directory (Milestone 4A)

- **Categories.** Medical, Psychological, Legal, Shelter/protection referral, Women's organizations and Social support. The database values are `medical`, `psychosocial`, `legal`, `protection`, `women_organizations` and `social_support`.
- **Verification rule.** A provider card shows a phone number and a Call button only when both `verified_on` and `verified_how` are set. Otherwise the number is hidden and the card says “Not yet verified”. The API also blanks an unverified phone before it reaches the browser.
- **Shelters.** The `protection` category never shows `public_location`; the API blanks it and the card shows “ask about referral” instead. A contact appears only if it is verified.
- **Simulated recipient.** `Simulated Recipient (demo)` stays in `GET /providers` for the 3A/3B report flow, but the directory filters it out.
- **Crisis card.** `GET /providers?crisis_card=1` returns only active providers with `crisis_card = true`, a phone, `verified_on` and a non-empty `verified_how`. The web caches the last response in `localStorage`, and the service worker caches the same endpoint network-first, so the card still opens offline with its numbers.
- **Wording.** Each card says “verified as of [date]”. The directory says “This is not a list of all services in Ethiopia.”

### `db/providers.verified.json`

The file is a JSON array and ships as `[]`. Each entry supports:

```json
{
  "id": "optional UUID; when omitted a name match is updated or a new id is made",
  "name": "Organization name",
  "category": ["medical", "psychosocial", "legal", "protection", "women_organizations", "social_support"],
  "description": { "am": "…", "en": "…", "om": "…", "ti": "…" },
  "services": ["medical_care", "counselling"],
  "languages": ["am", "en", "om", "ti"],
  "phone": "+251… or null",
  "website": "https://… or null",
  "hours": "Monday–Friday, 9:00–17:00 or null",
  "public_location": "Street address or null; ignored for protection providers",
  "city": "Addis Ababa",
  "accepts_referrals": false,
  "verified_on": "YYYY-MM-DD",
  "verified_how": "phone call, date, who you spoke to",
  "crisis_card": false,
  "is_active": true
}
```

Run `npm run db:load-providers` after editing. The loader validates the whole file before writing and refuses any entry that has a phone but is missing `verified_on` or `verified_how`, or any `crisis_card: true` entry that is not verified. It never prints a phone number or a key. Do not put a number in the repository until a teammate has called it and recorded the date and method.

## Addis AI adapter (Milestone 4A)

- **Interface.** `chat(messages, lang)`, `transcribe(audio, lang)` and `speak(text, lang)`.
- **Mock is the default.** `MockAddis` returns fixed lines and no audio. It never calls the network or stores input.
- **Selection.** Live is used only when `AI_PROVIDER=addis` (or `live`), `LIVE_AI=true` and `ADDIS_API_KEY` is non-empty. `LIVE_AI=false`, an empty key, or `AI_PROVIDER=mock` always selects the mock. The app starts and runs with an empty key.
- **Routes.** `POST /stt` takes multipart `audio` plus an optional `language`, returns `{ text, language, mock }`, and never stores or logs the audio or transcript. `POST /tts` takes `{ text, language }`, serves a pre-generated MP3 from `apps/web/public/audio/<lang>/` first if one exists, and only then calls live TTS. Both are rate limited. `GET /api/ai/status` reports `provider`, `live`, `mock` and capabilities, never a key.
- **Logs.** Only method, path, status and duration. No text, audio, transcripts, phones or keys.
- **Live limitations.** Chat sends the last user message as `prompt` and an empty `conversation_history` because the docs do not document the history item shape. The live chat response is wrapped in `data.response_text`; the adapter accepts that shape and the older flat shape. English TTS throws “not configured” because no English voice is documented. English assistant answers do not call the model or a translation endpoint; they use the seeded English entry body. Live calls are unit-tested against a mocked HTTP layer.
- **Pre-generated audio.** `npm run audio:pregenerate` generates fixed Amharic strings (crisis card text, the three promises, the home greeting) into `apps/web/public/audio/am/` when live mode is configured. In mock mode it prints a message and exits.
- **Smoke test.** `npm run smoke:addis` prints exactly `No ADDIS_API_KEY set, skipping live smoke test` when no key exists. With a key it runs synthetic chat and TTS per language and STT when `scripts/sample-am.wav` exists, printing latency and pass/fail only. Do not run it unless you intend to spend credits.
- **Live verification (Milestone 4C).** Chat and TTS passed for `am`, `om` and `ti`. TTS now sends the required `client_request_id`. STT remains untested until a sample WAV is available. `npm run assistant:risky` is a manual live review script and is deliberately not part of `npm test`.

## Ask Lesua (Milestone 4B)

- **Route.** `POST /assistant/message` accepts `{ text, tile?, language }` only. It has no report fields, performs no writes, and never picks a recipient or submits anything.
- **Order of checks.** A literal crisis-phrase match first (English and placeholder Amharic list); a match returns the fixed crisis card and **never calls the model**. Emergency and medical terms are checked next, then legal/custody/divorce terms, then phone-number/shelter/hotline/address terms. Each returns its fixed answer without a model call. Otherwise entries are filtered by language and optional tile, ranked by keyword overlap with a minimum score, and the top three are sent to the adapter with the B8 system prompt. English answers use the seeded English entry body directly, with no model or translation call; only entries longer than about 120 words are trimmed. Normal model answers target 6 to 8 short sentences or about 100 to 120 words, while crisis, emergency, legal and number answers stay short. With no match, the API returns the exact English fallback `I don't have reviewed information on that.` and points to Find Support without a model call.
- **Retrieval threshold.** Exact keyword hits score highest, title words score above body words, and entries below the minimum score are discarded. Generic verbs such as `leave`, `tell`, `should`, `what` and `how` are stopwords. Safety-planning entries 17/18 only match planning terms such as plan, prepare, bag, exit plan or phone safety.
- **Related fallback.** If nothing meets the strict score but there is some lexical overlap, the API returns the closest reviewed entry with a lead sentence saying it is related information, not a direct answer. If there is no overlap at all, it returns the honest no-match fallback. This broadens coverage without letting the model invent facts.
- **Prompt hard rules.** The model may only restate or summarize the supplied entries. It may not add steps, tips, laws, custody or legal claims, medical advice, or contact details; may not claim it can examine or explain the law; may not name a phone number, police, ambulance, or emergency service by number; may not use a title or name; and must answer in at most four short sentences.
- **Phone guard.** A sentence containing a phone-like string is removed whole unless its digits match an active provider with both `verified_on` and `verified_how`. No `[phone number removed]` placeholder is left behind. If every sentence is removed, the no-match fallback is shown.
- **Legal-claim guard.** When a retrieved entry is tagged rights or legal, an answer that introduces `law`, `court`, `custody`, or the checked Amharic equivalents without those terms appearing in the entries is replaced by the no-match fallback pointing to Find Support.
- **Draft knowledge.** All starter entries are drafts with no reviewer. `ALLOW_DRAFT_KNOWLEDGE` defaults to `true` in development and `false` in production. When any selected entry is a draft, the reply carries `draft: true` and the UI shows **Draft content, not yet reviewed**.
- **No text retention.** Message text, transcripts and audio are never logged or stored. Request logs keep method, path, status and duration only.
- **UI.** Six tiles, Amharic default, suggested questions, voice state machine (`Listening...`, transcribing, editable transcript, error with Retry and Type instead), and quick exit / clear session / switch to cover all remove the conversation by leaving the screen.
- **Audio.** Nothing auto-plays. A manual Listen button tries a pre-generated MP3 first, then `/tts`, then the browser speech synthesizer. If none works, the answer stays as text and the button becomes **Audio pending**.
- **Voice.** Recording needs a secure browser context. The UI now distinguishes insecure HTTP, blocked microphone permission, missing browser/device support, an empty recording and a failed transcription, and always offers the typing fallback. Use `http://localhost:4174` or HTTPS; a plain HTTP LAN address cannot open the microphone.
- **Review status.** The knowledge is generic and avoids laws, procedures, medical advice, phone numbers, organization names and digits. Review needs are listed in [`docs/KNOWLEDGE_TODO.md`](./docs/KNOWLEDGE_TODO.md).
- **Honesty.** Answers come from reviewed entries; when Lesua does not know, she says so and shows verified services. The UI states that she is not always right and cannot send help or call anyone.

## USSD-style simulator (Milestone 5A)

- **What it is.** A server-rendered feature-phone page at `GET /ussd-sim` and a plain-text `POST /ussd` route taking `{ sessionId, text }`. It is a simulator only: no operator, aggregator or short code.
- **Six screens.** Language, need, contact, consent, PIN plus summary, then case code and status/withdraw help. Input is digits only; invalid input re-shows the screen; `0` goes back where it makes sense.
- **Sessions.** In-memory only, keyed by `sessionId`, expiring after two minutes without input. The phone number lives only in the session if she chooses call or SMS, and is never written to a table, log or error. Choosing no contact never asks for a number.
- **Submission.** Confirmation reuses the 3A submit logic: one referral for the chosen need, `channel = 'ussd'`, per-referral AES-256-GCM payload, consent record, case code and bcrypt PIN. The accepting provider is fetched from the database, never hard-coded. The shared payload fields are `need`, `language` and `contact_preference` only.
- **Status and withdraw.** The case code and PIN work with the existing `/reports/status` and `/reports/withdraw` routes.
- **Wording.** Every screen carries `SIMULATED DEMO. Synthetic data only. Not connected to any operator.` The page says “USSD-style simulator”, never “live USSD” or “works on any phone”.
- **Admin.** The inbox and detail show the referral channel, including `USSD-style simulator`.
- **Access.** A link appears on the full home and never on the cover screen.

## Community (Milestone 5B)

- **Demo identity.** Each browser gets a random device token in `localStorage`. The server stores only an HMAC in `users.tg_hash` and assigns an “Example member” pseudonym. There is no login, Telegram identity or pseudonym-creation endpoint.
- **Writing.** Kagatemegn and Amakirgni both have a composer for an example experience or question. Amakirgni questions have a comment box. Posts and replies are shared through the backend, not just kept on one device.
- **Delete and block.** Authors can delete their own post or comment from the three-dot menu. Hide and Block are device-local: hidden posts/replies and blocked members persist in `localStorage` and can be unblocked from Profile. Quick exit keeps them; Clear my session and Reset app wipe them.
- **Safety checks.** Writes reject phone numbers, links and email-style contact details. Crisis phrases are held: the content is not stored or published, and the author is pointed to Emergency numbers. Bodies are limited to 1000 characters and write routes are rate limited.
- **Reports.** The three-dot menu reports a post, reply or person using six fixed reasons. `POST /flags` stores no reporter identity, rejects unknown targets and exact duplicate open flags, and is log-redacted.
- **Moderation.** `/admin` has a Flags section with Dismiss, Warn, Restrict and Remove. Actions write `audit_log`; Remove hides the post or reply; Restrict sets the example member to `restricted`. Removed content disappears from `GET /posts`.
- **Isolation.** Community queries do not read report tables, and report queries do not read community tables. Tests enforce both directions.
- **Honesty.** This is a synthetic demo community, not a live or anonymous community of real women. Nothing from it appears on cover screens. Every post and reply is labelled as synthetic.

## Binawkew (Milestone 6A)

- **Home card.** One static card, always Mamitu Gashe, fetched from `GET /cards/current`. No rotation, timer or random choice. It shows card text, “Draft, not yet reviewed”, Read more and More stories. It is never a content-warning card.
- **List and detail.** `GET /cards?lang=` returns eight short story cards. Each opens a detail view with the woman’s name, detail text, a separately labelled **A note from Lesua** motivation box, manual Listen and Back. No photos of real people.
- **Content warnings.** Bogaletch, Jaha and Pelicot are gated behind Content warning → Show / Skip on both list and detail. Mamitu carries the label “A childbirth-injury story”.
- **Removed before shipping.** The Bogaletch 97% sentence, the Kakenya 13-girls phrase and the Pelicot team-sentence were removed. Part A.3, A.4, A.5 and Part D are not seeded as UI text. No helpline or phone number appears in any card.
- **Sources.** The exact source copy is in `docs/BINAWKEW_SOURCES.md`; primary-source and native-Amharic review needs are in `docs/BINAWKEW_REVIEW.md`. No source URL exists yet.
- **Audio.** Pre-generated audio first, then `/tts`, then browser speech synthesis. Nothing auto-plays; if none works, Listen is replaced by Audio pending.
- **Access.** Binawkew is only on the full screen and never on cover screens.

## Her Opportunities (Milestone 6B-1)

- **Browse only.** The overview shows featured and closing-soon sample listings, four section tiles (Jobs, Education & Scholarships, Skills & Training, Entrepreneurship & Financial), a Saved link and a Share an Opportunity button.
- **Job Board.** Keyword, location, remote/on-site/hybrid, experience, employment type and education filters, including “No degree required”.
- **Cards.** Every card says “Sample (demo)”, shows a deadline, “Not yet verified”, a “Fee required” badge when set, Save, Details and “Report a suspicious listing”. Detail adds eligibility, cost, the deadline and the standing notice “Never pay to apply. Lesua doesn't guarantee any job, grant or loan.”
- **Saved.** Saved listings live in `localStorage` on the device only. They survive reloads and are wiped by Clear my session. The Saved screen sorts by deadline and tags listings closing within seven days.
- **Visibility.** Only `status = 'approved'`, unexpired listings are returned. Three open flags hide a listing from lists and detail until an admin reviews it.
- **Honesty.** Seeded listings are synthetic, use “Sample Organization”, have no application URLs and never name a hackathon partner. The six partners are seeded with `relationship_with_leswa = 'none'` and are never shown in the app. Entrepreneurship cards do not promise loans, grants or services.
- **Access.** The full Her Opportunities screens are not on the cover screen or in cover navigation.

## Share an Opportunity and admin review (Milestone 6B-2)

- **Form.** Title, organization, category, description, official application link or source, optional deadline, location and extra information. It shows the exact review notice and the “Do not include personal phone numbers” warning before sending.
- **No accounts.** A submission is written to `opportunity_submissions` as `pending` with `submitted_by = NULL`. Nothing is written to `opportunities` until an admin approves it. Phone-like text is rejected and the route is rate-limited.
- **Device status.** The device keeps only the submission ids in `localStorage` and asks `GET /opportunity-submissions/status?ids=` for pending, in-review, approved or rejected. The endpoint returns status and reject reason only, never content.
- **Admin queue.** The admin Opportunities tab lists pending submissions with the seven-item checklist. Approve stays disabled until the five key checks are ticked: official source reachable, employer or program real, no fee requested, deadline not passed, and no personal-contact-only offer. The other two checks stay advisory. A separate “Verified” choice controls the listing’s verified date and sample status. Reject needs a reason. Every approve, reject, restore and hide writes an `audit_log` row.
- **Flagged listings.** Listings with three or more open flags appear in the admin tab with Restore and Hide. Restore dismisses the open flags and returns a hidden listing to approved; Hide sets it to hidden.
- **Seed.** One pending synthetic submission is seeded for the demo queue; it is never published by the seed.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | DB + api + web; `-- --tunnel` adds cloudflared |
| `npm run dev:api` | API only (tsx watch) |
| `npm run dev:web` | Web only (Vite) |
| `npm run dev:ui-live` | Serve the built app on port 4174 with the configured live/mock AI for manual testing |
| `npm run db:up` / `db:down` | Start or stop Postgres |
| `npm run db:migrate` | Apply pending plain-SQL migrations |
| `npm run db:seed` | Insert synthetic seed data (idempotent) |
| `npm run db:check` | Validate schema and seed with PGlite |
| `npm run db:load-providers` | Upsert `db/providers.verified.json` (refuses unverified phones) |
| `npm run audio:pregenerate` | Live-only fixed Amharic MP3s into `apps/web/public/audio/am/` |
| `npm run smoke:addis` | Synthetic live smoke test; skips cleanly with no key |
| `npm test` | Vitest: api then web |
| `npm run test:assistant` | Run the forty-nine Ask Lesua questions and guardrails in mock mode |
| `npm run assistant:risky` | Manual live review of twelve risky English questions; spends credits and prints answers |
| `npm run test:e2e` | Playwright against the production preview |
| `npm run build` | Build web, then api |
| `npm run preview -w @leswa/web` | Serve `apps/web/dist` on port 4173 |
| `npm start` | Serve the production build (API + web dist) |
| `npm run typecheck` | TypeScript, no emit |

`npm run build && npm start` serves the built web app from the API. `WEB_DIST` defaults to `apps/web/dist`.

## Tests

```bash
npm test                          # Vitest: api then web
npm run test:assistant            # 49-question routing and guardrail runner (mock)
npx playwright install chromium   # once per machine
npm run test:e2e                  # production preview, service worker active
```

The web unit suite covers the quick-exit and clear-session split, the silent wrong PIN, the cover blocked-word scan, the 60-second idle watcher, the i18n rules, the directory phone rule and the cached crisis numbers. The API suite covers the support-request submit/status round trip, consent mismatch, the under-18 stop, per-referral field isolation, identity separation, withdraw behaviour, the 15-minute PIN lockout with a fake clock, day precision, admin authentication and audit rows, drafts, provider filters, the verified-provider loader, crisis-card selection, adapter selection, LiveAddis against mocked HTTP, AI route log redaction, rate limiting, and the assistant's crisis, emergency/medical, legal, number-request and retrieval-threshold rules, sentence-level phone guard, legal-claim fallback, English direct-entry answers, draft label and log-redaction rules. The API test runner forces `AI_PROVIDER=mock` and `LIVE_AI=false`, so `npm test` never calls the live API even when `.env` selects live. Reporting and assistant tests use PGlite, so they need no Docker. The assistant runner checks all forty-nine fixture questions in mock mode, that crisis, emergency, legal, number and no-match replies never call the model, that English uses no model call, that unlisted-number sentences are removed, and that drafts are refused when disabled. The Playwright suite covers first-load storage, onboarding, the cover scan in Amharic and English across all four tabs, the wrong-PIN-then-correct-PIN flow, the offline crisis card, the Find Support directory, Ask Lesua typing, draft label, Listen without autoplay, the inline crisis card, and the six-screen USSD-style simulator through to the admin inbox with `channel = 'ussd'`. The USSD API suite also checks two-minute expiry with a fake clock, invalid digits, no-contact behaviour, phone non-leakage in tables and logs, and status/withdraw with the USSD case code and PIN. The community suite checks synthetic labels, pseudonymous posting and commenting, own-content deletion, contact-detail and crisis guards, flag validation and deduplication, write rate limiting, moderation and audit rows, removed content disappearing, restricted authors, device-local hide/block persistence and report/community table isolation. Playwright covers both community tabs, posting, commenting, deleting, hiding, blocking a post author and a commenter, unblocking, reporting, admin flag dismissal, and the cover screen remaining free of community content. Binawkew tests cover the static home card, eight-card list, content-warning gates, detail motivation box, draft labels, no autoplay, the removed text and the exact source-file checksum. Her Opportunities tests cover the eleven visible sample listings, the expired and flag-hidden exclusions, every filter, three-flags-then-hidden, the fee badge, device-only saved persistence, Clear my session wiping saved listings, no partner names, and the standing notice. Share an Opportunity tests cover the pending-only submission, phone rejection, status-only lookup, rate limiting, admin session requirements, approve and reject with audit rows, verified versus sample listings, and flagged-listing hide/restore. Playwright covers the full submit → admin approve → listing appears → flag ×3 → admin restore flow.

Playwright builds the web app and serves it through `scripts/e2e-server.ts` on port 4173, so the service worker and the real assistant route are both active. On a Linux machine missing browser system libraries, use `npx playwright install --with-deps chromium` (needs sudo). The Playwright test uses an in-process PGlite database and needs no Docker.

## Environment

All configuration is environment-only. See `.env.example` for every variable. `.env` is ignored by Git.

- `DATABASE_URL` — Postgres connection string.
- `AI_PROVIDER=mock` — `mock` by default. Set `addis` (or `live`) with `LIVE_AI=true` and a key to use live Addis AI.
- `LIVE_AI=false` — when false, the mock and cached behaviour are forced everywhere.
- `ADDIS_API_KEY` — backend-only key. Empty by default. Never commit it and never prefix it with `VITE_`.
- `ADDIS_BASE_URL` — defaults to `https://api.addisassistant.com`.
- `ALLOW_DRAFT_KNOWLEDGE` — `true` in development and `false` in production by default. When false, only `status = 'approved'` knowledge is retrieved.
- `ENCRYPTION_KEY` — 32 bytes as 64 hex characters.
- `REPORT_ENC_KEY` — 32 bytes as base64 for AES-256-GCM referral payloads. Required in production; the `.env.example` value is a public development key only.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD_HASH` — admin login. The hash is bcrypt; the `.env.example` value is for local development only.
- `ADMIN_SESSION_SECRET` — optional signing key for the admin cookie. When empty, a separate key is derived from `REPORT_ENC_KEY`.
- `VITE_QUICK_EXIT_URL` — neutral site used by quick exit outside Telegram. Defaults to `https://www.google.com/`.
- `TUNNEL_HOST` / `API_PROXY_TARGET` — dev tunnel and Vite proxy.
- `WEB_DIST` — static files served by the API in production.

`VITE_QUICK_EXIT_URL` is baked into the web bundle at build time, so set it before `npm run build`.

## Safety rules kept in this milestone

- Request bodies, IPs, phone numbers and secrets are never logged. The request logger prints method, path and status only.
- Provider seeds have `phone = NULL` and `verified_on = NULL`. The one accepting destination is exactly `Simulated Recipient (demo)`.
- The prohibited provider short codes from the plan appear nowhere in the application code, seed data or configuration.
- The crisis-number list starts empty. A number can appear only from a provider marked `crisis_card = true` with both `verified_on` and `verified_how` recorded in a logged call.
- `/stt` and `/tts` never log audio, text, transcripts or keys. The AI status response never contains a key.
- Ask Lesua never logs or stores message text, and request logs keep method, path, status and duration only. The assistant receives no report data and performs no writes.
- Crisis phrases are checked before retrieval and before the model. A match returns the fixed crisis card and makes no AI call.
- Assistant answers filter phone-like strings through the verified-provider directory. A sentence containing an unverified number is removed whole; if none remain, the no-match fallback is shown.
- Starter knowledge is draft-only with no reviewer. The UI labels every draft answer, and production retrieval defaults to approved entries only.
- Web strings carry `status: 'reviewed' | 'pending'`; every string is currently `pending`. Oromo and Tigrinya fall back to English and are labelled preview.
- Report routes never read a session. Admin routes use a separate httpOnly admin cookie and write an audit row per action. Nothing collects an incident report yet.

## Layout

```
apps/
  api/          Hono API, AI adapters, static hosting
  web/          React safety shell, cover mode, directory and i18n
    public/sw.js  offline app-shell and crisis-card cache
    public/audio/ fixed pre-generated audio, empty until live generation
db/
  migrations/   plain SQL
  seed.sql      synthetic data only
  providers.verified.json  your verified provider list (empty by default)
scripts/        dev, migrate, seed, provider loader, schema check, audio and smoke scripts
docs/           deployment runbook, research library, Binawkew source and review notes
e2e/            Playwright safety-shell, community and Binawkew tests
```
