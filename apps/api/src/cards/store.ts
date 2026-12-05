import type { Db } from '../db.js'

export interface BinawkewCard {
  id: string
  kind: string
  title: string
  card_text: string
  detail_text: string
  motivation: string
  content_warning: boolean
  card_label: string | null
  review_status: string
  position: number
  source_url: string | null
  source_note: string | null
}

interface CardRow {
  id: string
  kind: string
  title: string
  card_text: string
  detail_text: string
  motivation: string | null
  content_warning: boolean
  card_label: string | null
  review_status: string
  position: number
  source_url: string | null
  source_note: string | null
}

export async function listBinawkewCards(db: Db, language = 'am'): Promise<BinawkewCard[]> {
  const lang = language === 'am' ? 'am' : 'en'
  const result = await db.query<CardRow>(
    `select c.id, c.title, c.card_text, c.detail_text,
            m.card_text as motivation,
            c.content_warning, c.card_label, c.review_status, c.position, c.kind, c.source_url, c.source_note
       from knowledge_cards c
       left join knowledge_cards m
         on m.id = c.motivation_id and m.kind = 'motivation'
      where c.kind in ('story', 'knowledge', 'rights')
        and c.language = $1
      order by c.position, c.id`,
    [lang],
  )
  return result.rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    card_text: row.card_text,
    detail_text: row.detail_text,
    motivation: row.motivation ?? '',
    content_warning: row.content_warning,
    card_label: row.card_label,
    review_status: row.review_status,
    position: Number(row.position),
    source_url: row.source_url,
    source_note: row.source_note,
  }))
}

export async function currentBinawkewCard(
  db: Db,
  language = 'am',
): Promise<BinawkewCard | null> {
  const cards = await listBinawkewCards(db, language)
  return cards[0] ?? null
}
