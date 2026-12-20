import { useEffect, useState } from 'react'
import { useStore } from './store'

/** Herbario by day, Noche after sunset. San Salvador's sun sets around 17:30-18:15 all year. */
export function isNightHour(d: Date = new Date()): boolean {
  const h = d.getHours() + d.getMinutes() / 60
  return h >= 18 || h < 6
}

export function useThemeMode(): 'day' | 'night' {
  const pref = useStore((s) => s.settings.theme)
  const [night, setNight] = useState(isNightHour())
  useEffect(() => {
    const id = setInterval(() => setNight(isNightHour()), 60_000)
    return () => clearInterval(id)
  }, [])
  const mode = pref === 'auto' ? (night ? 'night' : 'day') : pref
  useEffect(() => {
    document.documentElement.dataset.theme = mode
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', mode === 'night' ? '#121A14' : '#FBFAF6')
  }, [mode])
  return mode
}
