/**
 * Counts repeated presses inside a time window. Used for the triple-tap and
 * the three Escape presses. Pure and clock-injectable so it can be tested.
 */
export interface MultiPressOptions {
  required: number
  windowMs: number
  onTrigger: () => void
  now?: () => number
}

export function createMultiPress({
  required,
  windowMs,
  onTrigger,
  now = Date.now,
}: MultiPressOptions): () => void {
  let count = 0
  let last = 0

  return () => {
    const time = now()
    if (count > 0 && time - last > windowMs) count = 0
    last = time
    count += 1
    if (count >= required) {
      count = 0
      last = 0
      onTrigger()
    }
  }
}
