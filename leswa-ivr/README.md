# Lesua IVR — simulated voice support line

**Live demo:** https://leswa-ivr-r13s0g.freebuff.site — open it and press **Call 8091**
on the handset. Staff dashboard PIN: `2468`.

![Caller handset and admin queue](docs/screenshot.png)

A keypad-only, buttoned-phone IVR demo for **Lesua (ለሷ)**, a women's support line in
Ethiopia. Callers hear spoken menus in **Amharic (default), Afaan Oromoo, Tigrinya or
English**, can reach emergency numbers and information, and can leave a **consented
support request** without giving a name or phone number. Staff then work the request in
the admin dashboard.

This is a simulation: there is no telephone line, no real caller and no backend. The
call happens on the page, the prompts are served like real IVR recordings, and requests
are stored in this browser only. Everything here is synthetic demo data.

## Run it

```bash
bun install
bun run dev        # http://127.0.0.1:5191
bun run build      # production build into dist/
bun run preview    # preview the build
```

The page has two tabs: **Caller phone** (the demo handset for the **8091** line — call
`8091` from the handset card to start) and **Admin**. The number lives in one constant,
`LINE_NUMBER` in `src/components/Device.jsx`. You can
press keys on screen or use the keyboard — digits, `*`, `#`, and Enter for hash,
Backspace for star. The handset plays the prompt audio when it exists and always shows
the same words as captions.

## Caller flow

| Step | Keys |
| --- | --- |
| Welcome / language | 1 Amharic · 2 Afaan Oromoo · 3 Tigrinya · 4 English |
| Main menu | 1 emergency help · 2 medical · 3 legal · 4 psychological · 5 request progress · 6 information · 7 repeat menu · 9 back · 0 repeat |
| Emergency numbers | police 991 · Red Cross ambulance 907 · GBV line 7711 · anti-trafficking line 8797 · 0 repeat · 9 main menu |
| Information | 7 topics · 0 repeat · 9 back to the main menu |
| Support request | category → consent to contact? → safe contact time (including a specific time typed as 4 digits + `#`) → phone call / SMS / no follow-up → summary → consent → 6-digit reference code + 4-digit private access code |
| Request progress | reference code + private access code → discreet or detailed update → change contact preference / withdraw the request |

Throughout: `9` goes back, `0` repeats, `*` deletes the last digit, `#` confirms.
A request is created only when the caller presses `1` at the consent step; hanging up
before that sends nothing.

## Admin workflow

**Admin** tab → staff PIN (`2468` in this demo build) → pick who you are working as →
open a request to see the consent scope and safe contact preference, assign it to a
staff member, log partner contact, record partner acceptance or decline, change the
status, and add notes. Every action is written to the request history with the staff
member's name and time. The demo reset button restores the seed requests.

## Audio

Callers never install anything: an IVR plays recorded files, so the player tries, in
order, a recorded file, the browser demo voice, then captions. Recordings live in
`public/audio/<language>/<prompt>.mp3` and are served with `audio/mpeg`.

Free generation (see `public/audio/README.txt` for the full prompt list):

```bash
npm install addisai                # Afaan Oromoo and Tigrinya, free signup credit
export ADDIS_API_KEY=...
bun run audio                      # every fixable prompt, skips existing files
bun run audio --lang=am --force    # one language, overwrite
```

Amharic can also be generated with `edge-tts` (`pip install edge-tts`), which needs no
account. All three local languages are now recorded (18 static prompts each); the key
stays in `leswa-ivr/.env`, which is git-ignored — see `.env.example`.
The generator skips prompts that still contain `{placeholders}`: reference codes, times
and status updates are filled at run time, so they are stitched from fixed clips plus
digit segments in a later step. English is text-only in this build.

## Data, privacy and safety

- Requests persist under the `leswa-ivr-requests-v1` localStorage key, shared by the
  caller view and the dashboard; **Reset demo data** restores the seed requests.
- The dial screen lists the demo reference/access codes for testing the progress check.
- Only the category, the chosen safe contact method and time, and consent are collected
  — never a name, phone number, or account of what happened. Voicemail is never left.
- The emergency prompt gives numbers only; Lesua never dispatches police or an
  ambulance itself. Request contact happens only at the chosen time and method.

## Project layout

| Path | What it is |
| --- | --- |
| `src/App.jsx` | Page shell, tabs, store wiring, keyboard listener |
| `src/core/flow.js` | The call as a pure state machine: `press()` and `viewFor()` |
| `src/core/requests.js` | Request model, statuses, seed data, demo staff, labels |
| `src/core/store.js` | Persistence and the shared request queue API |
| `src/i18n/prompts.js` | Prompt catalogue, labels and information topics, 4 languages |
| `src/i18n/languages.js` | Languages, speech locales and the default |
| `src/audio.js` | Recording → demo voice → captions playback |
| `src/components/Device.jsx` | Simulated handset screens |
| `src/components/Keypad.jsx` | On-screen keypad |
| `src/components/AdminPanel.jsx` | Staff gate, request list and workflow |
| `src/ui.jsx`, `src/icons.jsx` | Shared interface pieces and icons |
| `scripts/generate-audio.mjs` | Free prompt-audio generator |
| `public/audio/` | Recorded prompts and their README |

## Deploy

`site-manifest.json` and `site-worker.js` deploy the built site as static assets
(Worker entrypoint serving `env.ASSETS`). Build first, then deploy the manifest with
`site-worker.js` and `dist/`;
see the live demo above for the deployed result.
