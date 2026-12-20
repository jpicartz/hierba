import { useSyncExternalStore } from 'react'

const QUERY = '(min-width: 900px)'

/** True on a laptop-width window. Phone and laptop get different layouts, same data. */
export function useWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(QUERY)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(QUERY).matches,
  )
}
