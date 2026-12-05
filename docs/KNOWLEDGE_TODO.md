# Knowledge review TODO

All starter knowledge entries in `db/seed.sql` are **drafts**:

- `status = 'draft'`
- `reviewed_by` is `NULL`
- `reviewed_on` is `NULL`

The Ask Lesua UI shows **"Draft content, not yet reviewed"** whenever any selected
entry is not approved. In production, `ALLOW_DRAFT_KNOWLEDGE` defaults to `false`,
so only `status = 'approved'` entries are used there.

Nothing here is legal advice, medical advice, or a verified service directory. Do
not publish these entries as reviewed until the checks below are signed off.

## Reviewers needed

| Role | What they must check |
| --- | --- |
| Native Amharic speaker | Every Amharic title, body, keyword and suggested question. Check tone, plain language, regional wording and whether the text is safe to read aloud. |
| Legal reviewer | The rights, reporting-choice and money/work entries. Confirm the wording does not imply a legal procedure, a guaranteed outcome, or a claim about the law. |
| GBV / psychosocial reviewer | The violence, safety, supporting-someone and asking-for-help entries. Confirm the wording is non-blaming, does not pressure a decision, and does not create a safety risk. |
| Product / safeguarding lead | The Lesua limits entry, action buttons, disclaimer and crisis hand-off. Confirm the product never implies it can send help or guarantee safety. |
| Service-directory owner | Future verified provider rows and the date/verification wording. The starter entries contain no organization names or phone numbers. |

## Entry-by-entry checklist

| IDs | Topic | Language coverage | Required review |
| --- | --- | --- | --- |
| `...001`, `...002` | What violence can look like | Amharic, English | Native Amharic + GBV reviewer. Confirm examples are inclusive and do not imply only physical violence counts. |
| `...003`, `...004` | What Lesua can and cannot do | Amharic, English | Native Amharic + product/safeguarding. Confirm the limits are accurate for this build. |
| `...005`, `...006` | Safer phone and chat habits | Amharic, English | Native Amharic + safeguarding. Confirm Telegram and quick-exit wording matches the actual app. |
| `...007`, `...008` | Reporting is your choice | Amharic, English | Native Amharic + legal. Confirm no reporting procedure, deadline, or legal claim is implied. |
| `...009`, `...010` | Money and work safety | Amharic, English | Native Amharic + legal. Confirm no employment, loan, or payment promise is implied. |
| `...011`, `...012` | Your rights, in plain language | Amharic, English | Native Amharic + legal. Confirm the general rights language is accurate and clearly not legal advice. |
| `...013`, `...014` | Looking for verified help | Amharic, English | Native Amharic + service-directory owner. Confirm verification wording matches the provider loader and UI. |
| `...015`, `...016` | Supporting someone else | Amharic, English | Native Amharic + GBV/psychosocial. Confirm the advice does not pressure the supporter or the person being supported. |
| `...017`, `...018` | A safer plan at home | Amharic, English | Native Amharic + GBV/safeguarding. Confirm the safety-planning text does not increase risk. |
| `...019`, `...020` | What asking for help can involve | Amharic, English | Native Amharic + psychosocial + legal. Confirm consent and information-sharing wording is accurate. |

## Crisis phrases

`config/crisis-phrases.json` is a **placeholder** list marked
`needs native speaker review`. A native Amharic speaker must review, shorten and
extend it before any real use. Crisis matching happens before retrieval and before
any model call, so a missed or over-broad phrase changes safety behaviour.

## Research expansion entries

The research expansion adds ten more topics (`...021` through `...040`):

| IDs | Topic | Required review |
| --- | --- | --- |
| `...021`, `...022` | Forms of violence | Native Amharic + GBV reviewer. Confirm the examples are inclusive and do not imply only physical violence counts. |
| `...023`, `...024` | Causes and risk factors | Native Amharic + GBV reviewer. Confirm risk factors do not blame survivors. |
| `...025`, `...026` | Consequences of violence | Native Amharic + GBV/health reviewer. Confirm no medical advice or unsupported prevalence claims. |
| `...027`, `...028` | Survivor-centred support | Native Amharic + GBV/psychosocial reviewer. Confirm safety, privacy and choice wording. |
| `...029`, `...030` | Five support steps | Native Amharic + GBV/psychosocial reviewer. Confirm the LIVES summary is accurate and not presented as training. |
| `...031`, `...032` | Barriers to help | Native Amharic + safeguarding reviewer. Confirm barriers are described without implying services are unavailable. |
| `...033`, `...034` | Support services in Ethiopia | Native Amharic + service-directory reviewer. Confirm no service is implied to be available or verified. |
| `...035`, `...036` | Technology-facilitated violence | Native Amharic + digital-safety reviewer. Confirm safety advice does not increase risk. |
| `...037`, `...038` | Children and harmful practices | Native Amharic + child-protection reviewer. Confirm wording is safe for children and does not imply legal or medical steps. |
| `...039`, `...040` | Prevention and community change | Native Amharic + GBV prevention reviewer. Confirm claims are general and not presented as evaluated local evidence. |

The source names are in each row's `source` field. Exact document titles, dates,
links and page references belong in `docs/RESEARCH_LIBRARY.md` and
`docs/RESEARCH_EVIDENCE_TEMPLATE.csv`, not in the public app text.

### Coverage expansion

| IDs | Topic | Required review |
| --- | --- | --- |
| `...041`, `...042` | What Lesua can help with | Native Amharic + product/safeguarding. Confirm the orientation text matches the current feature set. |
| `...043`, `...044` | Deciding whether to stay or leave | Native Amharic + GBV/psychosocial + legal. Confirm no pressure to stay or leave and no legal or custody claim. |
| `...045`, `...046` | Strong feelings after violence | Native Amharic + psychosocial/clinical reviewer. Confirm no diagnosis or medical advice. |
| `...047`, `...048` | Binawkew Part A.1: what GBV is | Native Amharic + GBV reviewer. Confirm the definition, examples and Pelicot wording. |
| `...049`, `...050` | Binawkew Part A.2: responses and support | Native Amharic + GBV/psychosocial reviewer. Confirm no pressure toward a decision and no service promise. |

## What must be supplied before release

1. Native Amharic review of every Amharic entry, suggested question and crisis phrase.
2. Legal review of the rights, reporting and money/work entries.
3. GBV/psychosocial review of the violence, safety, supporting and help-seeking entries.
4. A real verified provider list, with `verified_on` and `verified_how` recorded.
5. A live-AI evaluation with a real Addis key. The current build is mock-only by design.
6. A decision on whether draft knowledge may be shown in production.

Until then, keep the draft label visible and keep `ALLOW_DRAFT_KNOWLEDGE=false`
in production.
