# Lesua research library

This is the repository-side index for GBV research and evidence. It keeps the
**research library** separate from the **public app knowledge** in
`db/seed.sql`.

Do not commit survivor data, real case histories, private referrals, or downloaded
PDFs with restricted distribution. Store links, notes, verification dates and
review decisions here.

## Source library

| Source | Use it for | Priority | Link |
| --- | --- | --- | --- |
| WHO — Violence against women | Definitions, forms, risk factors, health consequences | Very high | https://www.who.int/news-room/fact-sheets/detail/violence-against-women |
| WHO — RESPECT women | Prevention framework and community interventions | High | https://www.who.int/publications/i/item/9789240117020 |
| GBV Pocket Guide | Safe basic support when a GBV specialist is not available; Amharic, Afaan Oromoo, Tigrinya and Somali versions | Very high | https://gbvguidelines.org/en/pocketguide/ |
| UNFPA Ethiopia | Ethiopian GBV response, national programmes, case management and SOPs | Very high | https://ethiopia.unfpa.org/en |
| Ministry of Women and Social Affairs | Ethiopian policies, guidelines and response mechanisms | Very high | Verify the current official page before citing |
| UNICEF | Violence against girls, child protection and harmful practices | High | https://www.unicef.org/ethiopia/ |
| UN Women | Women's rights, gender inequality and prevention | High | https://www.unwomen.org/en/what-we-do/ending-violence-against-women |
| Ethiopian Network of Women Shelters | Shelter, counselling and survivor-support resources | Very high | Verify the current organisation page before citing |
| ACAPS | Ethiopian GBV risks, humanitarian context and evidence | Very high | https://www.acaps.org/ |

## Five priority documents

1. WHO — *Violence against women* fact sheet and prevalence estimates.
2. Ethiopia — *National GBV Case Management Guideline* (UNFPA Ethiopia).
3. *GBV Pocket Guide* — Ethiopian context, including Amharic and other local-language editions.
4. Ethiopia — *National GBV Standard Operating Procedures* (UNFPA Ethiopia).
5. Ethiopian Network of Women Shelters — GBV case-management and shelter-counselling manuals.

For the UNFPA documents, use the UNFPA Ethiopia publications page rather than a
guessed deep link, and record the exact title, publication year and downloaded
file hash in the evidence database.

## Suggested Drive structure

```text
BRUH-ENAT-GBV-HACKATHON-2026/
  01_GBV_Foundations/
  02_Ethiopian_Context/
  03_Survivor_Centered_Care/
  04_Service_Ecosystem/
  05_Research_Papers/
  06_Problem_Discovery/
  07_Product_Research/
  08_Technical_Preparation/
  09_Pitch_and_Demo/
```

## Evidence database fields

Use `docs/RESEARCH_EVIDENCE_TEMPLATE.csv` as the starting workbook. Keep at
least these fields for every finding:

- finding
- source
- publication date
- geographic location
- methodology
- page or section
- evidence limitations
- implication for Lesua
- reviewer
- verification date

## App knowledge pipeline

Only a small, reviewed subset of the research library becomes public app
knowledge. Every app entry keeps:

- plain-language title and short body
- Amharic and English versions
- source name
- review status and reviewer
- verification date
- audio status

Starter entries are drafts. They must not invent laws, legal procedures, medical
advice, phone numbers, addresses, organization names or prevalence statistics.

## Security distinction

Ethiopia uses GBVIMS+ and related case-management systems for institutional GBV
data. Lesua's prototype is **not** a case-management system and must not collect
or store real survivor case histories, identities, abuse narratives or
confidential referrals. The prototype stores public educational information,
verified public service information and fictional demo data only.

## Review order

1. Native Amharic and English language review.
2. GBV/psychosocial review of definitions, causes, consequences and support text.
3. Legal review of rights, reporting and legal-information entries.
4. Service-directory verification with a logged call and date.
5. Product/safeguarding review before any production launch.
