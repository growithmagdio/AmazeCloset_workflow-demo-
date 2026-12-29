import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createStore, useStore, type StoreApi } from 'zustand'
import type { DemoData } from './types'
import { DATA_VERSION, seedData } from './seed'
import { localToday } from './format'

export interface Toast { id: number; text: string; tone: 'ok' | 'bad'; to?: string; cta?: string }
interface State {
  d: DemoData
  toast: Toast | null
  /** Change the demo data through one door; the updated copy is saved to this browser. */
  mutate: <T>(fn: (d: DemoData) => T) => T
  say: (text: string, tone?: Toast['tone'], link?: { to: string; cta: string }) => void
  hush: () => void
  load: (d: DemoData) => void
  reset: () => void
}
const read = (key: string): DemoData | null => {
  try { const raw = JSON.parse(localStorage.getItem(key) ?? 'null') as DemoData | null; return raw?.version === DATA_VERSION ? raw : null } catch { return null }
}
export function makeStore(key: string) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const store = createStore<State>((set, get) => ({
    d: read(key) ?? seedData(),
    toast: null,
    mutate: (fn) => { const d = structuredClone(get().d); const out = fn(d); set({ d }); return out },
    say: (text, tone = 'ok', link) => { clearTimeout(timer); set({ toast: { id: Date.now(), text, tone, ...link } }); timer = setTimeout(() => set({ toast: null }), 5200) },
    hush: () => set({ toast: null }),
    load: (d) => set({ d, toast: null }),
    reset: () => set({ d: seedData(), toast: null }),
  }))
  store.subscribe((s, p) => { if (s.d !== p.d) try { localStorage.setItem(key, JSON.stringify(s.d)) } catch { /* private mode: the demo still runs in memory */ } })
  return store
}
/** The website and presentation mode keep separate data, so a presentation never disturbs a manual run. */
export const siteStore = makeStore('amazecloset-demo-site')
export const presentStore = makeStore('amazecloset-demo-present')

const Ctx = createContext<StoreApi<State>>(siteStore)
export function DemoStore({ store, children }: { store: StoreApi<State>; children: ReactNode }) {
  useEffect(() => { const s = store.getState(); if (s.d.clockLive && s.d.clock !== localToday()) s.mutate((d) => { d.clock = localToday() }) }, [store])
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}
export const useD = () => useStore(useContext(Ctx), (s) => s.d)
export const useToast = () => useStore(useContext(Ctx), (s) => s.toast)
export const useAct = () => useContext(Ctx).getState()
/** Ticks once a second while a hold countdown is on screen. */
export function useNow(on: boolean) {
  const [now, set] = useState(Date.now)
  useEffect(() => { if (!on) return; set(Date.now()); const t = setInterval(() => set(Date.now()), 1000); return () => clearInterval(t) }, [on])
  return now
}
