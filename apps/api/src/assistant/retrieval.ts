import type { Db } from '../db.js'
import { normalizeForMatch } from './crisis.js'

export const ASSISTANT_TILES = [
  'understanding',
  'rights',
  'advice',
  'finding_help',
  'reporting',
  'supporting',
] as const

export type AssistantTile = (typeof ASSISTANT_TILES)[number]

const TILE_SET = new Set<string>(ASSISTANT_TILES)

export function isAssistantTile(value: unknown): value is AssistantTile {
  return typeof value === 'string' && TILE_SET.has(value)
}

export interface KnowledgeEntry {
  id: string
  collection: string
  topic_tile: string | null
  language: string
  title: string
  body: string
  keywords: string[]
  status: string
}

interface KnowledgeRow {
  id: string
  collection: string
  topic_tile: string | null
  language: string
  title: string
  body: string
  keywords: string[] | null
  status: string
}

const STOPWORDS = new Set([
  // English function words. Meaningful words like help, support, find, work and
  // money are deliberately not stopped.
  'a', 'about', 'am', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'for', 'from', 'get', 'got', 'had', 'has',
  'have', 'he', 'her', 'here', 'him', 'his', 'how', 'i', 'if', 'in', 'into', 'is',
  'it', 'its', 'just', 'leave', 'me', 'my', 'no', 'not', 'of', 'on', 'or', 'our', 'please',
  'she', 'should', 'so', 'some', 'tell', 'that', 'the', 'their', 'them', 'then',
  'there', 'these', 'they', 'this', 'to', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'who', 'why', 'will', 'with', 'would', 'you', 'your',
  // Amharic question words and particles. Meaningful words stay searchable.
  'እና', 'ወይም', 'ነው', 'ናት', 'ነኝ', 'ናቸው', 'ምን', 'ምንድነው', 'ምንድናቸው', 'እንዴት',
  'ለምን', 'ማን', 'የ', 'በ', 'ከ', 'ላይ', 'ውስጥ', 'እኔ', 'አንቺ', 'እሷ', 'ይህ', 'ያ', 'ነገር',
  'አንድ', 'ስለ', 'ግን', 'ስለዚህ', 'እባክሽ', 'እባክህ', 'አለ', 'አለች', 'እችላለሁ', 'ትችያለሽ',
])

export function tokenize(text: string): string[] {
  return normalizeForMatch(text)
    .split(' ')
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token))
}

/**
 * A match needs at least one exact keyword hit (or enough weighted title/body
 * evidence). Body-only matches never clear the threshold.
 */
const MIN_KEYWORD_SCORE = 6

/**
 * Words that appear across many topics. On their own they must not pull up a
 * whole entry: "How can I save money?" must not answer with the violence card
 * just because that card mentions money. They only count when the question
 * also carries a specific topic word.
 */
const GENERIC_KEYWORDS = new Set([
  'money', 'control', 'fear', 'harm', 'help', 'support', 'safety', 'work',
  'family', 'children', 'child', 'home', 'time', 'today', 'person', 'people',
  'life', 'body', 'someone', 'something', 'thing', 'things',
])

const SAFETY_PLAN_ENTRY_IDS = new Set([
  'e1000000-0000-4000-8000-000000000017',
  'e1000000-0000-4000-8000-000000000018',
])

const SAFETY_PLAN_TERMS = [
  'plan',
  'safety plan',
  'prepare',
  'bag',
  'exit plan',
  'phone safety',
  'እቅድ',
  'የደህንነት እቅድ',
  'ተዘጋጂ',
  'ቦርሳ',
  'የመውጫ እቅድ',
  'የስልክ ደህንነት',
]

function questionMentions(question: string, term: string): boolean {
  if (/^[a-z0-9 ]+$/.test(term)) {
    return new RegExp(`\\b${term}\\b`).test(question)
  }
  return question.includes(term)
}

function allowsEntry(entry: KnowledgeEntry, question: string): boolean {
  if (!SAFETY_PLAN_ENTRY_IDS.has(entry.id)) return true
  return SAFETY_PLAN_TERMS.some((term) => questionMentions(question, term))
}

export function rankKnowledge(
  entries: KnowledgeEntry[],
  question: string,
  limit = 3,
  minScore = MIN_KEYWORD_SCORE,
): Array<{ entry: KnowledgeEntry; score: number }> {
  const queryTokens = [...new Set(tokenize(question))]
  if (queryTokens.length === 0) return []

  const normalizedQuestion = normalizeForMatch(question)
  const eligible = entries.filter((entry) => allowsEntry(entry, normalizedQuestion))

  const scored = eligible.map((entry) => {
    const keywordSet = new Set(entry.keywords.flatMap((keyword) => tokenize(keyword)))
    const titleTokens = new Set(tokenize(entry.title))
    const bodyTokens = new Set(tokenize(entry.body))
    let score = 0
    const specificHit = queryTokens.some(
      (token) => keywordSet.has(token) && !GENERIC_KEYWORDS.has(token),
    )

    for (const token of queryTokens) {
      if (keywordSet.has(token)) {
        // A generic word alone does not identify a topic.
        score += GENERIC_KEYWORDS.has(token) ? (specificHit ? 6 : 0) : 6
        continue
      }
      // Amharic words often carry prefixes/suffixes. A guarded partial match
      // lets "ስልኬን" find the keyword "ስልክ" without matching one-letter noise.
      let keywordPartial = false
      for (const keyword of keywordSet) {
        if (
          keyword.length >= 3 &&
          token.length >= 3 &&
          (keyword.includes(token) || token.includes(keyword))
        ) {
          score += 3
          keywordPartial = true
          break
        }
      }
      // Title words are stronger than body words but weaker than an explicit
      // keyword match.
      if (!keywordPartial && titleTokens.has(token)) score += 4
      if (bodyTokens.has(token) && !(GENERIC_KEYWORDS.has(token) && !specificHit)) score += 1
    }

    return { entry, score }
  })

  return scored
    .filter((item) => item.score >= minScore)
    .sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id))
    .slice(0, limit)
}

/**
 * Approved entries only, unless the caller explicitly allows drafts. The
 * language filter is exact; tile is optional. No user text is written.
 */
export async function listKnowledgeEntries(
  db: Db,
  options: {
    language: string
    tile?: AssistantTile
    allowDraftKnowledge: boolean
  },
): Promise<KnowledgeEntry[]> {
  const result = await db.query<KnowledgeRow>(
    `select id, collection, topic_tile, language, title, body, keywords, status
       from knowledge_entries
      where language = $1
        and ($2::text is null or topic_tile = $2)
        and (status = 'approved' or $3::boolean = true)
      order by id`,
    [options.language, options.tile ?? null, options.allowDraftKnowledge],
  )

  return result.rows.map((row) => ({
    id: row.id,
    collection: row.collection,
    topic_tile: row.topic_tile,
    language: row.language,
    title: row.title,
    body: row.body,
    keywords: row.keywords ?? [],
    status: row.status,
  }))
}
