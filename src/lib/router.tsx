import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react'

interface Router { path: string; q: URLSearchParams; full: string; go: (to: string, o?: { replace?: boolean; keepScroll?: boolean }) => void; back: () => void; hash: boolean }
const Ctx = createContext<Router>(null!)
export const useRouter = () => useContext(Ctx)

/** Where overlays attach and what scrolls. In a preview frame both live inside the frame. */
export interface Stage { frame: boolean; overlay: HTMLElement | null; top: () => void }
export const StageCtx = createContext<Stage>({ frame: false, overlay: null, top: () => window.scrollTo(0, 0) })
export const useStage = () => useContext(StageCtx)

const build = (full: string, go: Router['go'], back: Router['back'], hash: boolean): Router => {
  const [path, qs = ''] = full.split('?')
  return { path: path || '/', q: new URLSearchParams(qs), full, go, back, hash }
}
const fromHash = () => { const h = location.hash.slice(1); return h.startsWith('/') ? h : '/' }

export function HashRouter({ children }: { children: ReactNode }) {
  const [full, set] = useState(fromHash)
  const keep = useRef(false)
  const stage = useStage()
  useEffect(() => { const f = () => set(fromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = useCallback<Router['go']>((to, o) => { keep.current = !!o?.keepScroll; set(to); try { if (o?.replace) history.replaceState(null, '', '#' + to); else location.hash = to } catch { /* sandboxed frame */ } }, [])
  const back = useCallback(() => history.back(), [])
  useEffect(() => { if (!keep.current) stage.top(); keep.current = false }, [full]) // eslint-disable-line
  const value = useMemo(() => build(full, go, back, true), [full, go, back])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
/** Used by the presentation frame: moves without touching the address bar. */
export function MemoryRouter({ start, children, onPath }: { start: string; children: ReactNode; onPath?: (p: string) => void }) {
  const [stack, set] = useState([start])
  const keep = useRef(false)
  const stage = useStage()
  const full = stack.at(-1)!
  const go = useCallback<Router['go']>((to, o) => { keep.current = !!o?.keepScroll; set((s) => (o?.replace ? [...s.slice(0, -1), to] : [...s, to])) }, [])
  const back = useCallback(() => set((s) => (s.length > 1 ? s.slice(0, -1) : s)), [])
  useEffect(() => { if (!keep.current) stage.top(); keep.current = false; onPath?.(full) }, [full]) // eslint-disable-line
  const value = useMemo(() => build(full, go, back, false), [full, go, back])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export function A({ to, children, onClick, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const r = useRouter()
  return (
    <a href={'#' + to} {...rest} onClick={(e) => { onClick?.(e); if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); r.go(to) }}>
      {children}
    </a>
  )
}
/** match('/p/:slug', '/p/zohra') -> { slug: 'zohra' } */
export function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/'), b = path.split('/')
  if (a.length !== b.length) return null
  const out: Record<string, string> = {}
  for (let i = 0; i < a.length; i++) if (a[i].startsWith(':')) out[a[i].slice(1)] = decodeURIComponent(b[i]); else if (a[i] !== b[i]) return null
  return out
}
