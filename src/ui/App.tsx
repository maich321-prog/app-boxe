import { useEffect, useState } from 'preact/hooks'
import { addDays, toLocalISO } from '../domain/dates'
import type { Profile } from '../domain/types'
import { defaultProfile } from '../storage/db'
import type { Store } from '../storage/store'
import { Mobility, MobilitySession, MobilityTestForm } from './Mobility'
import { MorningForm } from './MorningForm'
import { Session } from './Session'
import { LogForm } from './LogForm'
import { Settings } from './Settings'
import { Tests } from './Tests'
import { Today } from './Today'
import { Week } from './Week'
import { LOAD_ERROR, StoreContext } from './storeContext'

export function navigate(path: string) {
  location.hash = path
}

function currentRoute(): string {
  const h = location.hash.replace(/^#/, '')
  return h === '' ? '/' : h
}

function TabBar({ route }: { route: string }) {
  const tab = (href: string, label: string, active: boolean) => (
    <a href={href} class={active ? 'tab active' : 'tab'} aria-current={active ? 'page' : undefined}>
      {label}
    </a>
  )
  const isMob = route.startsWith('/mobilite')
  const isToday = route !== '/semaine' && route !== '/reglages' && !isMob
  return (
    <nav class="tabbar" aria-label="Onglets">
      {tab('#/', "Aujourd'hui", isToday)}
      {tab('#/mobilite', 'Mobilité', isMob)}
      {tab('#/semaine', 'Semaine', route === '/semaine')}
      {tab('#/reglages', 'Réglages', route === '/reglages')}
    </nav>
  )
}

export function App({ store, today }: { store: Store; today?: string }) {
  const [route, setRoute] = useState(currentRoute())
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState('')
  const [clock, setClock] = useState(() => toLocalISO(new Date()))
  const day = today ?? clock

  useEffect(() => {
    const onHash = () => {
      setRoute(currentRoute())
      window.scrollTo?.(0, 0)
    }
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const refresh = () => setClock(toLocalISO(new Date()))
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      removeEventListener('focus', refresh)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      let p = await store.getProfile()
      if (!p) {
        p = defaultProfile(day)
        await store.saveProfile(p)
      } else if (!p.startDate) {
        p = { ...p, startDate: addDays(day, 1) }
        await store.saveProfile(p)
      }
      if (!cancelled) setProfile(p)
    })().catch(() => {
      if (!cancelled) setError(LOAD_ERROR)
    })
    return () => {
      cancelled = true
    }
  }, [store, day])

  let screen
  if (error) screen = <p class="banner error" role="alert">{error}</p>
  else if (!profile) screen = <p class="muted">Chargement…</p>
  else if (route === '/bilan') screen = <MorningForm today={day} />
  else if (route === '/reglages') screen = <Settings profile={profile} onSaved={setProfile} today={day} />
  else if (route.startsWith('/seance/')) {
    const [path, query = ''] = route.split('?')
    const vf = parseFloat(new URLSearchParams(query).get('vf') ?? '1')
    let code: string | null = null
    try {
      code = decodeURIComponent(path.slice('/seance/'.length))
    } catch {
      code = null
    }
    screen = code === null ? <Today profile={profile} today={day} /> : <Session key={code} code={code} volumeFactor={Number.isFinite(vf) ? vf : 1} />
  } else if (route === '/noter' || route.startsWith('/noter?')) {
    const q = new URLSearchParams(route.split('?')[1] ?? '')
    const prpe = q.get('prpe')
    const o = q.get('origin')
    screen = (
      <LogForm
        key={route}
        profile={profile}
        today={day}
        code={q.get('code') ?? undefined}
        plannedRpe={prpe !== null && prpe !== '' && Number.isFinite(Number(prpe)) ? Number(prpe) : undefined}
        origin={o === 'club' || o === 'solo' ? o : undefined}
      />
    )
  } else if (route === '/mobilite/bilan') screen = <MobilityTestForm today={day} />
  else if (route.startsWith('/mobilite/seance')) screen = <MobilitySession key={route} profile={profile} today={day} query={route.split('?')[1] ?? ''} />
  else if (route === '/mobilite' || route.startsWith('/mobilite?')) screen = <Mobility key={route} profile={profile} today={day} onProfile={setProfile} query={route.split('?')[1] ?? ''} />
  else if (route === '/test') screen = <Tests today={day} />
  else if (route === '/semaine') screen = <Week profile={profile} today={day} />
  else screen = <Today profile={profile} today={day} />

  return (
    <StoreContext.Provider value={store}>
      <main class="app">{screen}</main>
      <TabBar route={route} />
    </StoreContext.Provider>
  )
}
