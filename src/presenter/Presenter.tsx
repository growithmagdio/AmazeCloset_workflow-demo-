import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, List, Maximize, Monitor, Pause, Play, RotateCcw, Smartphone, X } from 'lucide-react'
import { DemoStore, presentStore, siteStore } from '@/lib/store'
import { MemoryRouter, StageCtx } from '@/lib/router'
import { ConciergeProvider } from '@/components/Concierge'
import { Site } from '@/App'
import { Btn, Img, cx } from '@/ui/kit'
import { JOURNEYS, SCENARIOS, stateFor, type Journey } from './scenes'

const KEY = 'amazecloset-demo-progress'
const readProgress = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} } }
const saveProgress = (p: Record<string, number>) => { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* keep in memory */ } }
const parse = () => { const [, , id = '', n = '1'] = location.hash.slice(1).split('/'); return { id, scene: Math.max(1, Number(n) || 1) - 1 } }
const goHash = (h: string) => { location.hash = h }
const resetAll = () => { siteStore.getState().reset(); presentStore.getState().reset(); saveProgress({}) }

export default function Presenter() {
  const [at, setAt] = useState(parse)
  useEffect(() => { const f = () => setAt(parse()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const j = [...JOURNEYS, ...SCENARIOS].find((x) => x.id === at.id)
  return j ? <Runner key={j.id} j={j} scene={Math.min(at.scene, j.scenes.length - 1)} /> : <Menu />
}

function Menu() {
  const [progress] = useState(readProgress), [sure, setSure] = useState(false), [done, setDone] = useState(false)
  return (
    <div className="stage min-h-dvh bg-night" style={{ '--sh': '100dvh' } as React.CSSProperties}>
      <main className="wrap py-10 desk:py-16">
        <div className="flex flex-wrap items-start justify-between gap-6"><div><img src="images/logo-light.png" alt="AmazeCloset" className="w-[170px]" /><h1 className="mt-8 max-w-[15ch]">Customer experience demo</h1><p className="mt-4 max-w-[54ch] text-[1.05rem] text-mute">Choose a journey to present it scene by scene, or open the website and use it yourself. Every scene is live: click anything inside the frame.</p></div>
          <div className="flex flex-wrap gap-3"><a href="#/" className="btn btn-line">Open the website</a><a href="#/admin" className="btn btn-line">Open the admin panel</a></div></div>
        <ol className="mt-12 grid gap-4 tab:grid-cols-2 desk:grid-cols-3">
          {JOURNEYS.map((j, i) => { const n = progress[j.id] ?? 0; return <li key={j.id}><a href={`#/present/${j.id}/${n + 1}`} className="group relative isolate flex h-full min-h-[300px] flex-col justify-end overflow-hidden border border-hair p-6 hover:border-gold desk:min-h-[360px]"><Img src={j.image} alt="" pos={j.pos} eager className="absolute inset-0 -z-10 size-full transition-transform duration-700 group-hover:scale-[1.03]" /><span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(13_11_9/0.95)_18%,rgb(13_11_9/0.35)_75%)]" /><span className="serif text-[2rem] leading-[1.05]">{i + 1}. {j.title}</span><span className="mt-1.5 text-ivory/85">{j.blurb}</span><span className="num mt-4 flex items-center justify-between text-[0.95rem]"><span className="font-semibold text-gold-2">{n ? `Resume at scene ${n + 1}` : 'Start demo'}</span><span className="text-mute">{j.scenes.length} scenes</span></span></a></li> })}
        </ol>
        <section className="mt-16" aria-labelledby="scn"><h2 id="scn">Scenarios</h2><p className="mt-2 text-mute">Jump straight to a situation a client is likely to ask about.</p>
          <ul className="mt-6 grid border-l border-t border-hair tab:grid-cols-2 desk:grid-cols-3">{SCENARIOS.map((s) => <li key={s.id}><a href={`#/present/${s.id}`} className="block h-full border-b border-r border-hair p-5 hover:bg-cocoa"><span className="block font-semibold">{s.title}</span><span className="mt-1 block text-[0.95rem] text-mute">{s.blurb}</span></a></li>)}</ul></section>
        <div className="mt-12 flex flex-wrap items-center gap-4"><Btn kind={sure ? 'wine' : 'line'} onClick={() => { if (!sure) return setSure(true); resetAll(); setSure(false); setDone(true) }}>{sure ? 'Yes, reset everything' : 'Reset all demo data'}</Btn><p className="text-mute" aria-live="polite">{done ? 'Everything is back to the original samples.' : 'Clears orders, bags, settings and scene progress in this browser.'}</p></div>
      </main>
    </div>
  )
}

const SPEEDS = [{ s: 5, l: 'Fast' }, { s: 8, l: 'Normal' }, { s: 13, l: 'Slow' }]
function Runner({ j, scene }: { j: Journey; scene: number }) {
  const [beat, setBeat] = useState(0), [run, setRun] = useState(0), [play, setPlay] = useState(false), [speed, setSpeed] = useState(8), [phone, setPhone] = useState(() => innerWidth < 900), [focus, setFocus] = useState(false), [list, setList] = useState(false)
  const s = j.scenes[scene], b = s.beats[Math.min(beat, s.beats.length - 1)], single = j.scenes.length === 1, jumpTo = useRef(0)
  // Scene state is loaded before the frame mounts, so the page never shows the previous scene's data.
  const start = useMemo(() => { const x = stateFor(b); presentStore.getState().load(x.data); return x.path }, [b, run]) // eslint-disable-line
  const go = useCallback((n: number, atBeat = 0) => { if (n < 0 || n >= j.scenes.length) return; jumpTo.current = atBeat; if (n === scene) setBeat(atBeat); else goHash(`/present/${j.id}/${n + 1}`); setRun((x) => x + 1); setList(false) }, [j, scene])
  useEffect(() => { setBeat(jumpTo.current); jumpTo.current = 0; if (!single) saveProgress({ ...readProgress(), [j.id]: scene }) }, [scene, j.id, single])
  const last = scene === j.scenes.length - 1 && beat === s.beats.length - 1
  const forward = useCallback(() => { if (beat < s.beats.length - 1) setBeat(beat + 1); else go(scene + 1) }, [beat, s, scene, go])
  useEffect(() => { if (!play) return; if (last) { const t = setTimeout(() => setPlay(false), speed * 1000); return () => clearTimeout(t) } const t = setTimeout(forward, speed * 1000); return () => clearTimeout(t) }, [play, speed, forward, last, run])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (e.defaultPrevented || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.closest('[data-frame]')) return; if (e.key === 'ArrowRight') go(scene + 1); if (e.key === 'ArrowLeft') go(scene - 1); if (e.key === ' ' && t.tagName !== 'BUTTON' && t.tagName !== 'A') { e.preventDefault(); setPlay((p) => !p) } }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [go, scene])
  useEffect(() => { const f = () => { if (!document.fullscreenElement) setFocus(false) }; document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  const full = async () => { const on = !focus; setFocus(on); try { if (on) await document.documentElement.requestFullscreen(); else if (document.fullscreenElement) await document.exitFullscreen() } catch { /* the frame may refuse; the wide layout still applies */ } }
  const ctl = 'grid size-12 flex-none place-items-center hover:bg-cocoa-2 disabled:opacity-30'
  const sceneList = <ol className="space-y-0.5">{j.scenes.map((x, i) => <li key={x.title}><button type="button" onClick={() => go(i)} aria-current={i === scene ? 'step' : undefined} className={cx('flex min-h-11 w-full items-center gap-3 px-3 py-1.5 text-left text-[0.95rem] leading-snug', i === scene ? 'bg-gold font-semibold text-[#1a1410]' : i < scene ? 'text-ivory hover:bg-cocoa' : 'text-mute hover:bg-cocoa')}><span className="num w-5 flex-none text-right">{i + 1}</span>{x.title}</button></li>)}</ol>
  return (
    <div className="stage flex h-dvh flex-col bg-night" data-presenter>
      <header className="flex items-center gap-3 border-b border-hair px-3 py-2 desk:px-5">
        <a href="#/present" className="btn btn-line btn-sm"><X size={16} aria-hidden /><span className="hidden tab:inline">Presentation menu</span><span className="tab:hidden">Menu</span></a>
        <div className="min-w-0 flex-1"><p className="hidden truncate text-sm text-mute tab:block">{single ? 'Scenario' : j.title}</p><p className="line-clamp-2 text-[0.95rem] font-semibold leading-tight tab:text-base" data-testid="scene-name" aria-live="polite">{single ? '' : `Scene ${scene + 1} of ${j.scenes.length}: `}{s.title}</p></div>
        <div role="radiogroup" aria-label="Preview size" className="flex">{([[true, 'Mobile preview', Smartphone], [false, 'Desktop preview', Monitor]] as const).map(([v, l, I]) => <button key={l} type="button" role="radio" aria-checked={phone === v} aria-label={l} title={l} onClick={() => setPhone(v)} className={cx('grid h-11 w-12 place-items-center border', phone === v ? 'border-gold bg-gold text-[#1a1410]' : 'border-hair hover:border-gold')}><I size={19} /></button>)}</div>
        <button type="button" onClick={full} aria-pressed={focus} aria-label="Full-screen presentation" title="Full-screen presentation" className={cx('hidden h-11 w-12 place-items-center border tab:grid', focus ? 'border-gold bg-gold text-[#1a1410]' : 'border-hair hover:border-gold')}><Maximize size={18} /></button>
      </header>
      <div className="flex min-h-0 flex-1">
        {!focus && <aside className="hidden w-[290px] flex-none flex-col overflow-y-auto border-r border-hair p-4 desk:flex"><div className="border border-line p-4"><p className="serif text-[1.45rem] leading-tight">{s.title}</p><p className="mt-2 text-[0.95rem] text-mute">{s.note}</p></div>{!single && <nav aria-label="Scenes" className="mt-4">{sceneList}</nav>}</aside>}
        <Frame key={`${j.id}-${scene}-${beat}-${run}`} start={start} spot={b.spot} phone={phone} onTouch={() => setPlay(false)} />
      </div>
      <footer className="border-t border-hair">
        <div className="h-[3px] bg-cocoa-2" role="progressbar" aria-label="Journey progress" aria-valuemin={1} aria-valuemax={j.scenes.length} aria-valuenow={scene + 1}><div className="h-full bg-gold transition-[width] duration-500" style={{ width: `${((scene + (beat + 1) / s.beats.length) / j.scenes.length) * 100}%` }} /></div>
        <p className="line-clamp-2 border-b border-hair px-4 py-2 text-sm text-mute desk:hidden">{s.note}</p>
        <div className="flex items-center gap-1 px-1 py-1 tab:gap-2 tab:px-4 tab:py-2">
          {!single && <><button type="button" className={ctl} aria-label="Previous scene" title="Previous scene" disabled={scene === 0} onClick={() => go(scene - 1)}><ChevronLeft /></button>
            <button type="button" className={cx(ctl, 'bg-gold text-[#1a1410] hover:!bg-gold-2')} aria-label={play ? 'Stop auto-play' : 'Auto-play walkthrough'} title={play ? 'Stop auto-play' : 'Auto-play walkthrough'} onClick={() => { if (!play && last) go(0); setPlay(!play) }}>{play ? <Pause size={20} /> : <Play size={20} />}</button>
            <button type="button" className={ctl} aria-label="Next scene" title="Next scene" disabled={scene === j.scenes.length - 1} onClick={() => go(scene + 1)}><ChevronRight /></button></>}
          <div className="scroller min-w-0 flex-1 gap-1.5 px-1" role="group" aria-label="Moments in this scene">{s.beats.map((x, i) => <button key={x.label} type="button" aria-pressed={i === beat} onClick={() => { setBeat(i); setRun((n) => n + 1) }} className="chip whitespace-nowrap !px-3 text-sm">{x.label}</button>)}</div>
          {!single && <label className="hidden items-center gap-2 text-sm text-mute tab:flex"><span>Auto-play</span><select className="field !min-h-11 !w-auto !py-1 text-ivory" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>{SPEEDS.map((x) => <option key={x.s} value={x.s}>{x.l}</option>)}</select></label>}
          <button type="button" className={ctl} aria-label={single ? 'Restart scenario' : 'Restart journey'} title={single ? 'Restart scenario' : 'Restart journey'} onClick={() => { setPlay(false); go(0) }}><RotateCcw size={19} /></button>
          {!single && <button type="button" className={cx(ctl, 'desk:hidden')} aria-label="Jump to scene" onClick={() => setList(true)}><List /></button>}
        </div>
      </footer>
      {list && <div className="fixed inset-0 z-50 flex flex-col bg-night p-4" role="dialog" aria-modal="true" aria-label="Jump to scene"><div className="mb-3 flex items-center justify-between"><h2 className="!text-[1.6rem]">{j.title}</h2><button type="button" autoFocus aria-label="Close" className={ctl} onClick={() => setList(false)}><X /></button></div><div className="overflow-y-auto">{sceneList}</div></div>}
    </div>
  )
}

/** The website, running for real inside a phone or desktop sized frame. */
function Frame({ start, spot, phone, onTouch }: { start: string; spot?: string; phone: boolean; onTouch: () => void }) {
  const box = useRef<HTMLDivElement>(null), scroll = useRef<HTMLDivElement>(null), [overlay, setOverlay] = useState<HTMLElement | null>(null), [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => { const el = box.current!, f = () => setSize({ w: el.clientWidth, h: el.clientHeight }); f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect() }, [])
  const tight = size.w < 560, pad = tight ? 0 : 20
  const W = phone ? (tight ? size.w : 390) : Math.max(1280, size.w - pad * 2), availW = size.w - pad * 2, availH = size.h - pad * 2
  const k = phone ? (tight ? 1 : Math.min(1, availH / 780)) : Math.min(1, availW / W), H = phone ? (tight ? availH : Math.min(844, availH / k)) : availH / k
  const top = useCallback(() => scroll.current?.scrollTo(0, 0), [])
  const stage = useMemo(() => ({ frame: true, overlay, top }), [overlay, top])
  useEffect(() => {
    if (!spot || !size.w) return
    const t = setTimeout(() => {
      const root = scroll.current, el = root?.querySelector<HTMLElement>(`[data-spot="${spot}"]`); if (!root || !el) return
      const dy = (el.getBoundingClientRect().top - root.getBoundingClientRect().top) / k, calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      root.scrollTo({ top: root.scrollTop + dy - (phone ? 84 : 160), behavior: calm ? 'auto' : 'smooth' })
    }, 450)
    return () => clearTimeout(t)
  }, [spot, size.w > 0]) // eslint-disable-line
  return (
    <div ref={box} className="relative min-w-0 flex-1 overflow-hidden bg-[#0a0807]">
      {size.w > 0 && <div data-frame={phone ? 'mobile' : 'desktop'} onPointerDown={onTouch} className={cx('absolute overflow-hidden bg-ink', !tight && 'border border-[#4a3b2b] shadow-[0_24px_70px_rgb(0_0_0/0.6)]', phone && !tight && 'rounded-[26px]')} style={{ width: W, height: H, transform: `scale(${k})`, transformOrigin: 'top left', left: Math.max(0, (size.w - W * k) / 2), top: Math.max(0, (size.h - H * k) / 2), '--sh': `${H}px` } as React.CSSProperties}>
        <DemoStore store={presentStore}><StageCtx.Provider value={stage}>
          <MemoryRouter start={start}><ConciergeProvider><div ref={scroll} className="stage h-full overflow-y-auto overflow-x-hidden"><Site /></div></ConciergeProvider></MemoryRouter>
          <div ref={setOverlay} className="stage pointer-events-none absolute inset-0 z-50" />
        </StageCtx.Provider></DemoStore>
      </div>}
    </div>
  )
}
