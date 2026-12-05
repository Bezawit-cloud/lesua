import { Hono } from 'hono'
import type { Context } from 'hono'
import { readJsonBody } from '../http.js'
import type { Db } from '../db.js'
import { findAcceptingProvider, submitReport, type ReportDeps } from '../report/store.js'
import type { Need } from '../report/validation.js'
import { UssdSessionStore, type UssdSession } from '../ussd/sessions.js'
import {
  USSD_BANNER,
  USSD_TITLE,
  ussdLanguageLabel,
  ussdPreviewNote,
  ussdStrings,
  type UssdContact,
  type UssdLanguage,
} from '../ussd/text.js'

const NEED_ORDER: Need[] = [
  'medical',
  'psychosocial',
  'legal',
  'protection',
  'information',
]
const CONTACT_ORDER: UssdContact[] = ['call', 'sms', 'none']
const CONSENT_VERSION = 'ussd-demo-v1'
const SESSION_ID = /^[A-Za-z0-9_-]{1,128}$/
const PHONE = /^[0-9]{7,15}$/
const PIN = /^[0-9]{4}$/

export interface UssdRouteDeps {
  db: Db
  report: ReportDeps
  sessions?: UssdSessionStore
}

function plain(c: Context, text: string): Response {
  return c.text(text, 200, { 'content-type': 'text/plain; charset=utf-8' })
}

function linesFor(
  language: UssdLanguage | null,
  body: string[],
  extra?: string,
): string {
  const preview = language ? ussdPreviewNote(language) : ''
  return [
    USSD_BANNER,
    USSD_TITLE,
    ...(preview ? [preview] : []),
    ...(extra ? [extra, ''] : []),
    ...body,
  ].join('\n')
}

function languageScreen(session: UssdSession, extra?: string): string {
  return linesFor(
    null,
    [
      ussdStrings('en').chooseLanguage,
      '1 አማርኛ',
      '2 English',
      '3 Afaan Oromoo',
      '4 ትግርኛ',
    ],
    extra,
  )
}

function needScreen(session: UssdSession, extra?: string): string {
  const strings = ussdStrings(session.language ?? 'en')
  return linesFor(
    session.language,
    [
      strings.needTitle,
      ...NEED_ORDER.map((need, index) => `${index + 1} ${strings.needLabels[need]}`),
      `0 ${strings.back}`,
    ],
    extra,
  )
}

function contactScreen(session: UssdSession, extra?: string): string {
  const strings = ussdStrings(session.language ?? 'en')
  return linesFor(
    session.language,
    [
      strings.contactTitle,
      ...CONTACT_ORDER.map(
        (contact, index) => `${index + 1} ${strings.contactLabels[contact]}`,
      ),
      `0 ${strings.back}`,
    ],
    extra,
  )
}

function phoneScreen(session: UssdSession, extra?: string): string {
  const strings = ussdStrings(session.language ?? 'en')
  return linesFor(
    session.language,
    [strings.phoneTitle, `0 ${strings.back}`],
    extra,
  )
}

function consentFields(session: UssdSession): string[] {
  const strings = ussdStrings(session.language ?? 'en')
  return [
    `${strings.needLabels[session.need ?? 'medical']}`,
    `${ussdLanguageLabel(session.language ?? 'en')}`,
    `${strings.contactLabels[session.contact ?? 'none']}`,
  ]
}

function consentScreen(session: UssdSession, extra?: string): string {
  const strings = ussdStrings(session.language ?? 'en')
  return linesFor(
    session.language,
    [
      strings.consentTitle,
      ...consentFields(session).map((field) => `- ${field}`),
      strings.consentNote,
      `1 ${strings.agree}`,
      `2 ${strings.back}`,
    ],
    extra,
  )
}

function pinScreen(session: UssdSession, extra?: string): string {
  const strings = ussdStrings(session.language ?? 'en')
  return linesFor(session.language, [strings.pinTitle, `0 ${strings.back}`], extra)
}

function summaryScreen(session: UssdSession, extra?: string): string {
  const strings = ussdStrings(session.language ?? 'en')
  return linesFor(session.language, [
    strings.summaryTitle,
    `${strings.needLabels[session.need ?? 'medical']}`,
    `${ussdLanguageLabel(session.language ?? 'en')}`,
    `${strings.contactLabels[session.contact ?? 'none']}`,
    strings.pinSet,
    `1 ${strings.send}`,
    `2 ${strings.cancel}`,
    `0 ${strings.back}`,
    ...(extra ? [extra] : []),
  ])
}

function sentScreen(session: UssdSession, caseCode: string): string {
  const strings = ussdStrings(session.language ?? 'en')
  return linesFor(session.language, [
    strings.sentTitle,
    `Case code: ${caseCode}`,
    strings.pinReminder,
    strings.statusHelp,
    strings.withdrawHelp,
  ])
}

function cancelledScreen(session: UssdSession): string {
  return linesFor(session.language, [ussdStrings(session.language ?? 'en').cancelled])
}

function failedScreen(session: UssdSession): string {
  return linesFor(session.language, [ussdStrings(session.language ?? 'en').failed])
}

function render(session: UssdSession, extra?: string): string {
  switch (session.state) {
    case 'language':
      return languageScreen(session, extra)
    case 'need':
      return needScreen(session, extra)
    case 'contact':
      return contactScreen(session, extra)
    case 'phone':
      return phoneScreen(session, extra)
    case 'consent':
      return consentScreen(session, extra)
    case 'pin':
      return pinScreen(session, extra)
    case 'summary':
      return summaryScreen(session, extra)
    default:
      return languageScreen(session)
  }
}

function invalid(session: UssdSession): string {
  return render(session, ussdStrings(session.language ?? 'en').invalid)
}

function page(): string {
  const banner = USSD_BANNER
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Lesua ${USSD_TITLE}</title>
  <style>
    :root {
      color-scheme: light;
      /* palette tokens: the single DESIGN.md palette */
      --surface: #FFF5E9;
      --card: #FFFFFF;
      --peach: #FAD2B8;
      --primary: #F4A261;
      --on-primary: #49352A;
      --text: #49352A;
      --secondary: #756A64;
      --sage: #E8EFE8;
      --rose: #F4E6E6;
      --outline: #ECE4DD;
      --screen: #EFECE6;
      --keypad: #E4DED7;
      --shadow: 0 12px 30px rgba(73,53,42,.12);
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--surface); color: var(--text); font-family: "Noto Sans Ethiopic", ui-sans-serif, system-ui, sans-serif; }
    main { width: min(100%, 380px); margin: 0 auto; padding: 16px 14px 28px; }
    .brand { display: flex; align-items: center; gap: 10px; margin: 12px 0 4px; }
    .brand img { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 1px solid var(--outline); }
    .sim-banner { background: var(--peach); color: var(--text); border: 1px solid var(--outline); padding: 10px 12px; font: 700 12px/1.4 ui-sans-serif, system-ui, sans-serif; text-align: center; border-radius: 10px; }
    h1 { font: 700 18px/1.3 "Noto Sans Ethiopic", ui-sans-serif, system-ui, sans-serif; margin: 0; }
    .intro { font: 14px/1.6 ui-sans-serif, system-ui, sans-serif; color: var(--secondary); margin: 0 0 12px; }
    .phone { background: var(--keypad); border: 1px solid var(--outline); border-radius: 22px; padding: 14px 12px 16px; box-shadow: var(--shadow); }
    .screen { background: var(--screen); border: 2px solid var(--outline); border-radius: 8px; min-height: 320px; padding: 14px; white-space: pre-wrap; overflow-wrap: anywhere; font: 14px/1.55 "Noto Sans Mono", ui-monospace, monospace; color: var(--text); }
    .controls { margin-top: 12px; }
    input { width: 100%; border: 1px solid var(--outline); border-radius: 8px; padding: 12px; font: 700 18px "Noto Sans Mono", ui-monospace, monospace; text-align: center; background: var(--card); color: var(--text); min-height: 48px; }
    .keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin-top: 8px; }
    button { min-height: 48px; border: 1px solid var(--outline); border-radius: 8px; padding: 11px 6px; font: 700 16px "Noto Sans Mono", ui-monospace, monospace; background: var(--keypad); color: var(--text); cursor: pointer; }
    button:active { transform: translateY(1px); }
    .send { background: var(--primary); color: var(--on-primary); }
    .clear { background: var(--rose); color: var(--text); }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-top: 7px; }
    .back { display: inline-flex; align-items: center; min-height: 48px; margin-top: 16px; color: var(--text); font: 14px ui-sans-serif, system-ui, sans-serif; }
    .note { margin-top: 12px; font: 14px/1.6 ui-sans-serif, system-ui, sans-serif; color: var(--secondary); }
    @media (prefers-reduced-motion: reduce) { button:active { transform: none; } }
  </style>
</head>
<body>
  <main>
    <div class="sim-banner" data-testid="ussd-banner">${banner}</div>
    <div class="brand"><img src="/logo.webp" alt="Lesua" width="40" height="40" loading="lazy" decoding="async" /><h1>Lesua ${USSD_TITLE}</h1></div>
    <p class="intro">Feature-phone menu simulation. Synthetic data only. Not connected to an operator, aggregator or short code.</p>
    <section class="phone" aria-label="USSD-style simulator">
      <pre class="screen" id="screen" data-testid="ussd-screen">Loading...</pre>
      <div class="controls">
        <input id="entry" data-testid="ussd-entry" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Digits" placeholder="Enter digits" />
        <div class="keypad" aria-label="Number pad">
          ${[1,2,3,4,5,6,7,8,9].map((n) => `<button type="button" data-key="${n}" data-testid="ussd-key-${n}">${n}</button>`).join('')}
          <button type="button" class="clear" data-testid="ussd-clear" id="clear">Clear</button>
          <button type="button" data-key="0" data-testid="ussd-key-0">0</button>
          <button type="button" class="send" data-testid="ussd-send" id="send">Send</button>
        </div>
      </div>
    </section>
    <p class="note">This page is a USSD-style simulator. It is not a live network service. Use localhost or HTTPS.</p>
    <a class="back" href="/?demo=full">Back to Lesua</a>
  </main>
  <script>
    (() => {
      const entry = document.getElementById('entry');
      const screen = document.getElementById('screen');
      const sessionId = (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'sim-' + Date.now() + '-' + Math.random().toString(16).slice(2);
      let busy = false;

      async function send(text) {
        if (busy) return;
        busy = true;
        try {
          const response = await fetch('/ussd', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId, text }),
          });
          const output = await response.text();
          screen.textContent = response.ok ? output : '${banner}\\n\\nSimulator unavailable. Try again.';
        } catch {
          screen.textContent = '${banner}\\n\\nSimulator unavailable. Try again.';
        } finally {
          busy = false;
          entry.value = '';
          entry.focus();
        }
      }

      document.querySelectorAll('[data-key]').forEach((button) => {
        button.addEventListener('click', () => {
          entry.value += button.getAttribute('data-key') || '';
          entry.focus();
        });
      });
      document.getElementById('clear').addEventListener('click', () => {
        entry.value = '';
        entry.focus();
      });
      document.getElementById('send').addEventListener('click', () => send(entry.value));
      entry.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          send(entry.value);
        }
      });

      send('');
    })();
  </script>
</body>
</html>`
}

export function createUssdRoutes(deps: UssdRouteDeps): Hono {
  const routes = new Hono()
  const sessions = deps.sessions ?? new UssdSessionStore(deps.report.clock)

  routes.get('/ussd-sim', (c) => c.html(page()))

  routes.post('/ussd', async (c) => {
    const json = await readJsonBody(c)
    if (!json.ok) return json.response
    const body = json.body
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return c.json({ error: 'invalid_ussd', message: 'Send sessionId and text.' }, 400)
    }
    const record = body as Record<string, unknown>
    const sessionId = record.sessionId
    if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) {
      return c.json({ error: 'invalid_session', message: 'A valid sessionId is required.' }, 400)
    }
    const text = typeof record.text === 'string' ? record.text.trim() : ''

    const { session, expired } = sessions.take(sessionId)
    if (expired) {
      return plain(c, languageScreen(session, ussdStrings('en').expired))
    }
    if (text === '') return plain(c, render(session))
    if (!/^[0-9]+$/.test(text)) return plain(c, invalid(session))

    if (session.state === 'language') {
      const language: UssdLanguage | null =
        text === '1' ? 'am' : text === '2' ? 'en' : text === '3' ? 'om' : text === '4' ? 'ti' : null
      if (!language) return plain(c, invalid(session))
      session.language = language
      session.state = 'need'
      return plain(c, needScreen(session))
    }

    if (session.state === 'need') {
      if (text === '0') {
        session.state = 'language'
        return plain(c, languageScreen(session))
      }
      if (text.length !== 1 || !/^[1-5]$/.test(text)) return plain(c, invalid(session))
      session.need = NEED_ORDER[Number(text) - 1] ?? null
      session.state = 'contact'
      return plain(c, contactScreen(session))
    }

    if (session.state === 'contact') {
      if (text === '0') {
        session.state = 'need'
        return plain(c, needScreen(session))
      }
      if (text.length !== 1 || !/^[1-3]$/.test(text)) return plain(c, invalid(session))
      session.contact = CONTACT_ORDER[Number(text) - 1] ?? null
      if (session.contact === 'none') {
        session.phone = null
        session.state = 'consent'
        return plain(c, consentScreen(session))
      }
      session.phone = null
      session.state = 'phone'
      return plain(c, phoneScreen(session))
    }

    if (session.state === 'phone') {
      if (text === '0') {
        session.phone = null
        session.state = 'contact'
        return plain(c, contactScreen(session))
      }
      if (!PHONE.test(text)) return plain(c, phoneScreen(session, ussdStrings(session.language ?? 'en').phoneInvalid))
      session.phone = text
      session.state = 'consent'
      return plain(c, consentScreen(session))
    }

    if (session.state === 'consent') {
      if (text === '2') {
        session.phone = null
        session.state = 'contact'
        return plain(c, contactScreen(session))
      }
      if (text !== '1') return plain(c, invalid(session))
      session.state = 'pin'
      return plain(c, pinScreen(session))
    }

    if (session.state === 'pin') {
      if (text === '0') {
        session.state = 'consent'
        return plain(c, consentScreen(session))
      }
      if (!PIN.test(text)) {
        return plain(c, pinScreen(session, ussdStrings(session.language ?? 'en').pinInvalid))
      }
      session.pin = text
      session.state = 'summary'
      return plain(c, summaryScreen(session))
    }

    if (session.state === 'summary') {
      if (text === '2') {
        sessions.delete(sessionId)
        return plain(c, cancelledScreen(session))
      }
      if (text === '0') {
        session.pin = null
        session.state = 'pin'
        return plain(c, pinScreen(session))
      }
      if (text !== '1') return plain(c, invalid(session))
      if (
        !session.language ||
        !session.need ||
        !session.contact ||
        !session.pin
      ) {
        sessions.delete(sessionId)
        return plain(c, failedScreen(session))
      }

      try {
        const provider = await findAcceptingProvider(deps.db)
        if (!provider) {
          sessions.delete(sessionId)
          return plain(c, failedScreen(session))
        }
        const fields = {
          need: session.need,
          language: session.language,
          contact_preference: session.contact,
        }
        const result = await submitReport(deps.report, {
          pathway: 'support_request',
          age_group: 'adult',
          language: session.language,
          pin: session.pin,
          recovery_word: null,
          channel: 'ussd',
          destinations: [
            {
              destination_id: provider.id,
              need: session.need,
              fields,
              consent: {
                fields_consented: Object.keys(fields),
                consent_text_version: CONSENT_VERSION,
              },
            },
          ],
        })
        sessions.delete(sessionId)
        return plain(c, sentScreen(session, result.case_code))
      } catch {
        sessions.delete(sessionId)
        return plain(c, failedScreen(session))
      }
    }

    sessions.delete(sessionId)
    return plain(c, languageScreen(session))
  })

  return routes
}
