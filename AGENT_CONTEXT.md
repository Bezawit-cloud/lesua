# AGENT_CONTEXT

Working notes for anyone (human or agent) joining the Lesua codebase.

## Product

- Name: **Lesua** (English) / **ለሷ** (Amharic). The logo artwork reads "LESUA".
- Tagline direction: Feel safe. Speak up. Move forward.
- Amharic-first, Telegram Mini App + PWA. Ethiopian women-centered support platform:
  Ask Lesua (assistant), Get Help & Report, Find Support, Kagatemegn, Amakirgni,
  Her Opportunities, Binawkew, USSD-style simulator, Admin console.
- Claims rule (plan A7): say "designed to feel safe", never "is safe/anonymous/guaranteed".

## Stack

- Frontend: `apps/web` — React 19 + Vite + Tailwind v4. Single-page state machine in `App.tsx`.
- Backend: `apps/api` — Hono + Postgres. Mock AI by default (`AI_PROVIDER=mock`, `LIVE_AI=false`).
- DB: `db/migrations` (applied in order), `db/seed.sql` (synthetic only, no real phones).
- Tests: web unit (Vitest, `apps/web/src`), API (Vitest, `apps/api/test`), E2E (Playwright `e2e/`).

## Commands

- `npm run typecheck` · `npm test` (api+web) · `npm run test:e2e`
- `npm run build` · `npm run db:check` · `npm run test:assistant`
- Local one-origin server: `npm run build && npm run dev:ui-live` → http://localhost:4174/
- Admin: `/admin` with `ADMIN_EMAIL` / bcrypt `ADMIN_PASSWORD_HASH` from `.env`.

## Rules that must survive any redesign

- Never modify API routes, validation, state machines, consent steps, storage keys or backend logic.
- Cover mode must never contain: Close, privacy chip, or the words
  violence / abuse / GBV / report / survivor / shelter / safe / support.
- Nothing autoplays; audio only inside a user gesture; text fallback always exists.
- 48px tap targets, 16px body text, 14px captions, no horizontal scroll at 360px.
- All i18n keys exist in both `am.ts` and `en.ts` with `status: 'pending'` until reviewed.
- The product name must never appear as the old spelling; `apps/web/src/name.test.ts` guards this.

## Deliberate internal identifiers (not renamed with the product)

`@leswa/*` npm scope, `leswa.*` localStorage/sessionStorage keys, `leswa-shell-v5` SW cache,
`leswa_admin_session` cookie, `x-leswa-audio` / `x-leswa-community` headers,
`relationship_with_leswa` DB column, `postgres://leswa:…` dev credentials, `AskLeswa`
component/import names, `__leswaSpoken` e2e hook, `leswa-e2e-admin` dev password,
`en-about-leswa`/`am-about-leswa` fixture ids, `community.talkToLeswa` i18n key.

## Current state

- Mock mode everywhere; knowledge entries are unreviewed drafts.
- Incident reporting is roadmap; the demo pathway is the support request.
- Translations pending native-speaker review; Afaan Oromoo and Tigrinya are preview languages.
