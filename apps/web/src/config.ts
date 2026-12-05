// Where a browser goes on quick exit. A neutral, ordinary site.
// Configure through VITE_QUICK_EXIT_URL; never hard-code a Lesua page.
export const QUICK_EXIT_URL =
  import.meta.env.VITE_QUICK_EXIT_URL?.trim() || 'https://www.google.com/'

export const DEMO_FULL_PARAM = 'demo'
export const CRISIS_PARAM = 'crisis'
export const SCREEN_PARAM = 'screen'

export interface UrlState {
  demoFull: boolean
  crisis: boolean
  screen: string | null
}

export function readUrlState(search: string): UrlState {
  const params = new URLSearchParams(search)
  return {
    demoFull: params.get(DEMO_FULL_PARAM) === 'full',
    crisis: params.get(CRISIS_PARAM) === '1',
    screen: params.get(SCREEN_PARAM),
  }
}
