import { randomUUID } from 'node:crypto'

interface StoredDraft {
  value: unknown
  expiresAt: number
}

const DEFAULT_TTL_MS = 10 * 60 * 1000
const DEFAULT_MAX_DRAFTS = 200

export interface DraftHandle {
  draft_id: string
  expires_in_seconds: number
}

/**
 * Short-lived, in-memory report drafts. Nothing here ever touches the database,
 * and the store disappears when the process restarts.
 */
export class DraftStore {
  private readonly drafts = new Map<string, StoredDraft>()

  constructor(
    private readonly now: () => Date = () => new Date(),
    private readonly ttlMs: number = DEFAULT_TTL_MS,
    private readonly maxDrafts: number = DEFAULT_MAX_DRAFTS,
  ) {}

  create(value: unknown): DraftHandle {
    this.prune()
    if (this.drafts.size >= this.maxDrafts) {
      const oldest = this.drafts.keys().next().value as string | undefined
      if (oldest) this.drafts.delete(oldest)
    }
    const draft_id = randomUUID()
    this.drafts.set(draft_id, { value, expiresAt: this.now().getTime() + this.ttlMs })
    return { draft_id, expires_in_seconds: Math.floor(this.ttlMs / 1000) }
  }

  update(draftId: string, value: unknown): DraftHandle | null {
    const existing = this.drafts.get(draftId)
    if (!existing || existing.expiresAt <= this.now().getTime()) {
      this.drafts.delete(draftId)
      return null
    }
    existing.value = value
    existing.expiresAt = this.now().getTime() + this.ttlMs
    return { draft_id: draftId, expires_in_seconds: Math.floor(this.ttlMs / 1000) }
  }

  get(draftId: string): unknown | null {
    const existing = this.drafts.get(draftId)
    if (!existing) return null
    if (existing.expiresAt <= this.now().getTime()) {
      this.drafts.delete(draftId)
      return null
    }
    return existing.value
  }

  private prune(): void {
    const now = this.now().getTime()
    for (const [id, draft] of this.drafts) {
      if (draft.expiresAt <= now) this.drafts.delete(id)
    }
  }
}
