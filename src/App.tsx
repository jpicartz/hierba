import { useState } from 'react'
import { useThemeMode } from './lib/theme'
import { Setup } from './screens/Setup'
import { useStore } from './lib/store'
import { Today } from './screens/Today'
import { Block } from './screens/Block'
import { CardView, Library } from './screens/Learn'
import { Questions } from './screens/Questions'
import { Danger } from './screens/Danger'
import { Settings } from './screens/Settings'
import { Sunday } from './screens/Sunday'
import { Herbarium } from './screens/Herbarium'
import { CheckIn, NightNote } from './screens/CheckIn'

export type Route =
  | { name: 'today' }
  | { name: 'block' }
  | { name: 'card'; id: string }
  | { name: 'library' }
  | { name: 'questions' }
  | { name: 'danger' }
  | { name: 'settings' }
  | { name: 'checkin' }
  | { name: 'night' }
  | { name: 'sunday' }
  | { name: 'herbarium' }

export type Go = (r: Route) => void

export default function App() {
  useThemeMode()
  const [route, setRoute] = useState<Route>({ name: 'today' })
  const ready = useStore((s) => !!s.settings.surgeryDate)
  const go: Go = (r) => {
    setRoute(r)
    window.scrollTo({ top: 0 })
  }
  const home = () => go({ name: 'today' })

  if (!ready) return <main className="app app-read"><Setup /></main>

  const key = route.name === 'card' ? `card-${route.id}` : route.name
  return (
    <main className={route.name === 'block' ? 'app app-dark' : route.name === 'today' || route.name === 'herbarium' ? 'app app-today' : 'app app-read'}>
      <div className="screen" key={key}>
        {route.name === 'today' && <Today go={go} />}
        {route.name === 'block' && <Block go={go} onExit={home} />}
        {route.name === 'card' && <CardView id={route.id} go={go} />}
        {route.name === 'library' && <Library go={go} />}
        {route.name === 'questions' && <Questions onBack={home} />}
        {route.name === 'danger' && <Danger onBack={home} />}
        {route.name === 'settings' && <Settings onBack={home} />}
        {route.name === 'checkin' && <CheckIn go={go} onDone={home} />}
        {route.name === 'sunday' && <Sunday go={go} onBack={home} />}
        {route.name === 'herbarium' && <Herbarium go={go} onBack={home} />}
        {route.name === 'night' && <NightNote onDone={home} />}
      </div>
    </main>
  )
}
