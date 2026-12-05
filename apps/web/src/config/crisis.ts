/**
 * Crisis card numbers.
 *
 * This file starts EMPTY on purpose. A number may be added only after a
 * teammate has called it and recorded the date and how it was confirmed.
 * Until then the crisis card shows the honest "numbers not yet verified" text.
 * Do not add any hotline number here without a logged call behind it.
 */
export interface CrisisNumber {
  id: string
  labelAm: string
  labelEn: string
  number: string
  /** ISO date of the call that confirmed it. */
  verifiedOn: string
  /** For example: 'phone call, 4 Dec 2026, asked for the GBV desk'. */
  verifiedHow: string
}

export const CRISIS_NUMBERS: ReadonlyArray<CrisisNumber> = []

export function verifiedCrisisNumbers(): CrisisNumber[] {
  return CRISIS_NUMBERS.filter(
    (item) => item.verifiedOn.trim() !== '' && item.verifiedHow.trim() !== '',
  )
}
