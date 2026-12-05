# Lesua deploy runbook

A checklist for someone who has never deployed this before. One Render web
service serves the built web app and the API. Postgres runs on Supabase. The
Telegram Mini App opens the Render URL.

Never paste a secret into chat, a ticket, a commit or a file in the repo. Set
secrets only in the Render dashboard or your local shell.

---

## A) GitHub

1. Create a **private** repository on GitHub named `lesua`.
2. From the project folder, add the remote and push the default branch:
   ```bash
   git remote add origin https://github.com/<you>/lesua.git
   git push -u origin main
   ```
3. In the repository settings, confirm **main** is the default branch.
4. Check that `.env` is not in the repository:
   `git ls-files | grep -E '^\.env$'` must print nothing.

## B) Supabase

1. Create a project. Choose a region close to your users.
2. Open **Connect** and copy the **Session pooler** connection string
   (not the direct connection, not the transaction pooler). Keep it private.
3. In your local shell, set `DATABASE_URL` to that string. Do not add it to any file.
4. Run, in order, from the project folder:
   ```bash
   npm run db:migrate
   npm run db:seed
   npm run db:load-providers
   npm run db:remote-check
   ```
5. `db:remote-check` creates a temporary schema, runs one synthetic support
   request, a status lookup, a withdraw refusal after receipt, a USSD submit and a
   community flag, then drops the schema. Each step prints pass or fail.
6. Migration `014_enable_rls.sql` turns on row level security for every public
   table with no policies. Supabase's public API (anon key) therefore cannot read
   any row. The server connects as the `postgres` role, which bypasses RLS, so the
   app keeps working. Do not add policies unless you intend to expose data.

## C) Render

1. In Render, choose **New > Blueprint** and select the GitHub repository. Render
   reads `render.yaml`.
2. Fill every variable in the table in section G. Those marked required must be
   set before the first deploy, or startup fails with a list of names (not values).
3. Deploy. The build runs `npm ci --include=dev && npm run build`. The start
   command is `npm start`.
4. Open `https://<service>.onrender.com/health` (expects `"status":"ok"`) and
   `/ready` (expects `"status":"ready"`).
5. Free-tier note: the service sleeps after about 15 minutes without traffic, and
   the first request after a sleep can take 30 to 60 seconds. Before a demo, open
   `/health` once. Tip: a free uptime pinger (for example a monitor that requests
   `/health` every 10 minutes) keeps it awake. Check the free plan limits first.

## D) BotFather

1. In Telegram, open @BotFather and send `/newbot`.
2. Use the neutral name and username chosen for the product, for example a name
   that reads "Lesua" with no safety words.
3. Send `/setdescription` and `/setabouttext`. The text is in
   `config/bot-profile.json`.
4. Send `/setuserpic` and use the Lesua logo from `apps/web/public`.
5. Set the Mini App URL through the menu button: `/setmenubutton`, then paste the
   Render URL (`MINI_APP_URL`).
6. Copy the bot token into Render as `TELEGRAM_BOT_TOKEN` only. Never in chat.

## E) Connect the bot

1. In Render, set `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` (a long random
   string: `openssl rand -hex 32`) and `MINI_APP_URL`. Redeploy.
2. On your laptop, set the same three values in your shell (not in `.env`):
   ```bash
   export TELEGRAM_BOT_TOKEN=...
   export TELEGRAM_WEBHOOK_SECRET=...
   export MINI_APP_URL=https://<service>.onrender.com
   npm run telegram:setup
   npm run telegram:check
   ```
3. `telegram:check` prints only the bot username and the webhook URL.
4. Send `/start` to the bot. You should get one neutral message with **Open** and
   **Not now**.

## F) Phone test script (two Android phones)

Use two phones, one with Telegram signed in as the tester. Mark each row pass or fail.

| # | Step | Expected | Pass / Fail |
|---|---|---|---|
| 1 | Send `/start` to the bot | One neutral message with Open and Not now | |
| 2 | Tap Open | The Mini App loads in Amharic by default | |
| 3 | Complete a support request end to end | A case code appears; no name is shown | |
| 4 | Check status with the case code and PIN | Status shows Submitted | |
| 5 | Quick exit inside Telegram | The app closes; reopening shows the cover | |
| 6 | Ask by voice (microphone) | Permission asked once; transcript appears to edit | |
| 7 | Listen on an answer | Audio plays only after tap; text stays visible | |
| 8 | Airplane mode, open the crisis card | Crisis card opens offline | |
| 9 | Long Amharic text in every input | Text wraps; no sideways scroll at 360px | |
| 10 | Keyboard open in a text box | Input stays visible above the keyboard | |
| 11 | Open `/admin` on a laptop browser | Login works; referral appears | |

Row 8 depends on the service worker caching the crisis card. If it fails, the
app does not yet meet that claim and the plan's wording must be narrowed.

## G) Environment variables

Set in the **Render dashboard** for the live service, or in your **local shell**
for scripts and tests. `.env.example` lists placeholders only.

| Name | Required | Example placeholder | Where set | What breaks without it |
|---|---|---|---|---|
| `NODE_ENV` | Yes (prod) | `production` | Render | Dev defaults apply: dev keys accepted, draft knowledge on |
| `PORT` | Set by Render | `10000` | Render (auto) | Server does not bind where Render expects |
| `DATABASE_URL` | Yes | `postgres://<user>:<password>@<host>:5432/postgres?sslmode=require` | Render; local shell for scripts | Startup fails; `/ready` returns 503 |
| `REPORT_ENC_KEY` | Yes | 32 bytes, base64 (`openssl rand -base64 32`) | Render | Startup fails; public dev key is refused |
| `SERVER_SECRET` | Yes | `openssl rand -base64 48` | Render | Startup fails; admin session and HMAC material unsafe |
| `ADMIN_EMAIL` | Yes | `ops@your-domain.example` | Render | Startup fails; `example.invalid` is refused |
| `ADMIN_PASSWORD_HASH` | Yes | bcrypt hash (see below) | Render | Startup fails; admin login unavailable |
| `AI_PROVIDER` | Yes | `mock` | Render | Defaults to `mock` |
| `LIVE_AI` | Yes | `false` | Render | Live AI stays off even with a key |
| `ADDIS_API_KEY` | Only for live AI | (secret, not shown) | Render | Live AI stays mock; no error shown to users |
| `ADDIS_BASE_URL` | Only for live AI | `https://api.addisassistant.com` | Render | Live calls fail when live AI is on |
| `ALLOW_DRAFT_KNOWLEDGE` | Yes | `false` | Render | Startup fails in production if unset; `true` shows unreviewed entries |
| `COMMUNITY_WRITE_ENABLED` | Yes | `true` | Render | Startup fails if unset; set `false` to stop all community writes |
| `BINAWKEW_ROTATION` | Yes | `on` | Render | Startup fails if unset; `off` keeps one card |
| `ALLOW_LEGAL_DRAFT_CARDS` | No | `false` | Render | Legal draft cards stay hidden |
| `TELEGRAM_BOT_TOKEN` | For Telegram | `123456:ABC...` (secret) | Render; local shell for setup | `/auth/telegram` and the webhook return 503 |
| `TELEGRAM_WEBHOOK_SECRET` | For Telegram | `openssl rand -hex 32` | Render; local shell for setup | Webhook returns 503; setup skips |
| `MINI_APP_URL` | For Telegram | `https://<service>.onrender.com` | Render; local shell for setup | Setup skips; Open button not shown |
| `VITE_QUICK_EXIT_URL` | Yes | `https://www.google.com/` | Render (build time) | Quick exit goes to the built-in default |

Generate the admin hash on your laptop. Type the password at the prompt; do not
store the output in a file:

```bash
node -e "console.log(require('bcryptjs').hashSync(process.env.P, 12))"
```

Run it with `P` set to your chosen password in the same shell, or use an
interactive prompt. Paste only the hash into Render.

## H) Fallbacks

- **Tunnel to the laptop** (if Render is down during a demo): run
  `npm run build && npm start` locally, then `cloudflared tunnel --url http://127.0.0.1:8787`.
  Set `MINI_APP_URL` to the tunnel URL, run `npm run telegram:setup`, and
  revert afterwards. ngrok works the same way.
- **Cached AI mode:** leave `LIVE_AI=false`. The app answers from reviewed
  entries and pre-generated audio, and says so when it does not know.
- **Backup video:** record the flow on the tested phone before the demo.
- **Roll back a deploy:** in Render, open the service, choose **Events** or
  **Deploys**, and redeploy the previous successful deploy. Database migrations
  are additive, so rolling back the code does not need a schema change.
- **Switch community writing off in one setting:** set `COMMUNITY_WRITE_ENABLED=false`
  and save. The service restarts; reads still work and every write returns 403.

## I) Secrets checklist

- [ ] No secret in the repository, in `.env` committed anywhere, or in chat.
- [ ] `.env` is ignored by git (`git check-ignore .env` prints `.env`).
- [ ] Production values exist only in Render and in your shell.
- [ ] Rotate any value that was ever pasted into chat, a screenshot or a shared file:
      the Supabase database password, `REPORT_ENC_KEY` (rotating it makes old
      referral payloads unreadable, so only do this before real data exists),
      `SERVER_SECRET`, `ADMIN_PASSWORD_HASH` (set a new password), the bot token
      (`/revoke` in BotFather), `TELEGRAM_WEBHOOK_SECRET` and `ADDIS_API_KEY`.
- [ ] After rotating the bot token, run `npm run telegram:setup` again.
- [ ] The dev login `admin@example.invalid` and `leswa-dev-admin` / `leswa-e2e-admin`
      are refused by the production guard. Confirm with a test deploy that
      startup fails if they are used.
