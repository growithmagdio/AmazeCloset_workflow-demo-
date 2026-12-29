import { useEffect, useId, useRef, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, ArrowLeft, Check as CheckIcon, Minus, Plus, X } from 'lucide-react'
import { A, useRouter, useStage } from '@/lib/router'
import { useAct, useToast } from '@/lib/store'
import { inr, shortDate } from '@/lib/format'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function Img({ src, alt, className, pos, eager }: { src: string; alt: string; className?: string; pos?: string; eager?: boolean }) {
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" className={cx('block bg-cocoa-2 object-cover', className)} style={pos ? { objectPosition: pos } : undefined} />
}

type BtnProps = { kind?: 'gold' | 'wine' | 'line'; sm?: boolean; to?: string; full?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>
export function Btn({ kind = 'gold', sm, to, full, className, children, ...rest }: BtnProps) {
  const c = cx('btn', `btn-${kind}`, sm && 'btn-sm', full && 'w-full', className)
  return to ? <A to={to} className={c}>{children}</A> : <button type="button" className={c} {...rest}>{children}</button>
}

interface Wrap { label: string; hint?: string; error?: string; optional?: boolean; className?: string }
function Shell({ label, hint, error, optional, className, id, children }: Wrap & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.925rem] font-semibold">{label}{optional && <span className="font-normal opacity-70"> (optional)</span>}</label>
      {children}
      {hint && !error && <p id={id + '-h'} className="mt-1.5 text-sm opacity-75">{hint}</p>}
      {error && <p id={id + '-e'} role="alert" className="mt-1.5 flex items-start gap-1.5 text-sm text-bad [.paper_&]:text-bad-d"><AlertCircle size={16} className="mt-0.5 flex-none" aria-hidden />{error}</p>}
    </div>
  )
}
const aria = (id: string, w: Wrap) => ({ id, 'aria-invalid': !!w.error, 'aria-describedby': w.error ? id + '-e' : w.hint ? id + '-h' : undefined })
export function Field({ label, hint, error, optional, className, ...rest }: Wrap & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId(), w = { label, hint, error, optional, className }
  return <Shell {...w} id={id}><input className="field" {...rest} {...aria(id, w)} /></Shell>
}
export function Select({ label, hint, error, optional, className, children, ...rest }: Wrap & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId(), w = { label, hint, error, optional, className }
  return <Shell {...w} id={id}><select className="field" {...rest} {...aria(id, w)}>{children}</select></Shell>
}
export function Area({ label, hint, error, optional, className, ...rest }: Wrap & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId(), w = { label, hint, error, optional, className }
  return <Shell {...w} id={id}><textarea rows={3} className="field" {...rest} {...aria(id, w)} /></Shell>
}
export function Tick({ checked, onChange, children, error }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; error?: string }) {
  return (
    <div>
      <label className="flex min-h-11 items-start gap-3 py-2"><input type="checkbox" className="tick" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={!!error} /><span className="text-[0.95rem]">{children}</span></label>
      {error && <p role="alert" className="text-sm text-bad [.paper_&]:text-bad-d">{error}</p>}
    </div>
  )
}

export interface Opt { value: string; label: ReactNode; off?: boolean; title?: string }
export function Chips({ label, value, onChange, options, hideLabel, className }: { label: string; value: string; onChange: (v: string) => void; options: Opt[]; hideLabel?: boolean; className?: string }) {
  const id = useId()
  return (
    <div className={className}>
      <p id={id} className={hideLabel ? 'sr-only' : 'mb-2 text-[0.925rem] font-semibold'}>{label}</p>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-2">
        {options.map((o) => <button key={o.value} type="button" role="radio" aria-checked={value === o.value} disabled={o.off} title={o.title} className="chip" onClick={() => onChange(o.value)}>{o.label}</button>)}
      </div>
    </div>
  )
}
/** The one control that decides everything else on a product page. Gold means rent, burgundy means buy. */
export function RentBuy({ mode, onChange, rent, buy, className }: { mode: 'rent' | 'buy'; onChange: (m: 'rent' | 'buy') => void; rent: string; buy: string; className?: string }) {
  const b = (m: 'rent' | 'buy', title: string, sub: string) => (
    <button type="button" role="tab" aria-selected={mode === m} onClick={() => onChange(m)} data-mode={m}
      className={cx('flex min-h-[68px] flex-1 flex-col items-start justify-center border px-4 py-2 text-left transition-colors', mode === m ? (m === 'rent' ? 'border-gold bg-gold text-[#1a1410]' : 'border-wine-2 bg-wine text-ivory') : 'border-hair bg-transparent text-ivory hover:border-gold')}>
      <span className="text-[1.05rem] font-bold leading-tight">{title}</span><span className={cx('num text-sm', mode !== m && 'text-mute')}>{sub}</span>
    </button>
  )
  return <div role="tablist" aria-label="Rent or buy" data-spot="switch" className={cx('flex', className)}>{b('rent', 'Rent', rent)}{b('buy', 'Buy', buy)}</div>
}
export function Qty({ value, onChange, max = 9, min = 1, label = 'quantity' }: { value: number; onChange: (n: number) => void; max?: number; min?: number; label?: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center border border-hair [.paper_&]:border-[#b9a88f]">
      <button type="button" className="grid size-11 place-items-center disabled:opacity-35" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}><Minus size={16} /></button>
      <span className="num w-8 text-center font-semibold" aria-live="polite">{value}</span>
      <button type="button" className="grid size-11 place-items-center disabled:opacity-35" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={16} /></button>
    </div>
  )
}

export function Sheet({ title, onClose, children, side, foot, wide }: { title: string; onClose: () => void; children: ReactNode; side?: boolean; foot?: ReactNode; wide?: boolean }) {
  const { overlay } = useStage()
  const box = useRef<HTMLDivElement>(null)
  const close = useRef(onClose); close.current = onClose
  useEffect(() => {
    const last = document.activeElement as HTMLElement | null
    box.current?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current() }
      if (e.key !== 'Tab' || !box.current) return
      const f = [...box.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,select,textarea,[tabindex="0"]')].filter((x) => x.offsetParent !== null)
      if (!f.length) return
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === box.current)) { e.preventDefault(); f.at(-1)!.focus() } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus() }
    }
    document.addEventListener('keydown', key, true)
    return () => { document.removeEventListener('keydown', key, true); last?.focus?.() }
  }, [])
  if (!overlay) return null
  return createPortal(
    <div className={cx('pointer-events-auto absolute inset-0 z-10 flex bg-black/65 fade', side ? 'justify-end' : 'items-end justify-center tab:items-center tab:p-6')} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        className={cx('flex max-h-full flex-col border-line bg-ink outline-none', side ? 'slide h-full w-full border-l tab:w-[460px]' : cx('rise max-h-[92%] w-full border', wide ? 'tab:max-w-3xl' : 'tab:max-w-xl'))}>
        <div className="flex items-center justify-between gap-4 border-b border-hair px-5 py-3"><h2 className="text-[1.6rem]">{title}</h2><button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-11 place-items-center hover:text-gold-2"><X size={22} /></button></div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {foot && <div className="border-t border-hair bg-cocoa px-5 py-4">{foot}</div>}
      </div>
    </div>, overlay)
}
export function Toaster() {
  const t = useToast(), { hush } = useAct(), { overlay } = useStage(), { full } = useRouter()
  // A notice belongs to the page it appeared on. One raised in the last second survives the move it caused.
  useEffect(() => { if (t && Date.now() - t.id > 1000) hush() }, [full]) // eslint-disable-line
  if (!overlay) return null
  return createPortal(
    <div aria-live="polite" className="absolute inset-x-0 bottom-[84px] z-20 flex justify-center px-4 desk:bottom-6">
      {t && (
        <div key={t.id} className={cx('rise pointer-events-auto flex max-w-lg items-center gap-3 border bg-[#f6efe6] py-2 pl-4 pr-2 text-[0.95rem] text-[#1d1814] shadow-2xl', t.tone === 'bad' ? 'border-bad' : 'border-gold')}>
          {t.tone === 'bad' ? <AlertCircle size={18} className="flex-none text-bad-d" aria-hidden /> : <CheckIcon size={18} className="flex-none text-ok-d" aria-hidden />}
          <span>{t.text}</span>
          {t.to && <A to={t.to} onClick={hush} className="inline-flex min-h-11 flex-none items-center whitespace-nowrap font-bold text-wine underline underline-offset-4">{t.cta}</A>}
          <button type="button" onClick={hush} aria-label="Dismiss" className="grid size-11 flex-none place-items-center"><X size={16} /></button>
        </div>
      )}
    </div>, overlay)
}

export interface Step { label: string; date?: string; state: 'done' | 'now' | 'next'; note?: ReactNode }
/** Vertical status list used by rental, purchase, refund and partner tracking. */
export function Track({ steps }: { steps: Step[] }) {
  return (
    <ol className="relative">
      {steps.map((s, i) => (
        <li key={s.label + i} aria-current={s.state === 'now' ? 'step' : undefined} className="relative flex gap-4 pb-6 last:pb-0">
          {i < steps.length - 1 && <span aria-hidden className={cx('absolute left-[13px] top-7 h-full w-px', s.state === 'done' ? 'bg-gold' : 'bg-hair [.paper_&]:bg-paper-line')} />}
          <span aria-hidden className={cx('relative z-[1] mt-0.5 grid size-7 flex-none place-items-center rounded-full border', s.state === 'done' ? 'border-gold bg-gold text-[#1a1410]' : s.state === 'now' ? 'border-gold-2 bg-wine text-ivory ring-4 ring-gold/25' : 'border-hair bg-ink [.paper_&]:border-paper-line [.paper_&]:bg-transparent')}>
            {s.state === 'done' ? <CheckIcon size={15} /> : s.state === 'now' ? <span className="size-2 rounded-full bg-ivory" /> : null}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <p className={cx(s.state === 'next' ? 'text-mute [.paper_&]:text-paper-mute' : 'font-semibold', s.state === 'now' && 'text-gold-2 [.paper_&]:text-wine')}>{s.label}<span className="sr-only">{s.state === 'done' ? ', done' : s.state === 'now' ? ', current step' : ', upcoming'}</span></p>
              {s.date && <span className="num text-sm text-mute [.paper_&]:text-paper-mute">{s.state === 'next' ? 'around ' : ''}{shortDate(s.date)}</span>}
            </div>
            {s.note && <div className="mt-1 text-sm text-mute [.paper_&]:text-paper-mute">{s.note}</div>}
          </div>
        </li>
      ))}
    </ol>
  )
}
export function Rows({ rows, className }: { rows: ([ReactNode, ReactNode] | false | null | undefined)[]; className?: string }) {
  return <dl className={cx('divide-y divide-hair [.paper_&]:divide-paper-line', className)}>{rows.filter(Boolean).map((r, i) => <div key={i} className="flex items-baseline justify-between gap-6 py-2.5"><dt className="text-mute [.paper_&]:text-paper-mute">{(r as [ReactNode, ReactNode])[0]}</dt><dd className="num text-right font-medium">{(r as [ReactNode, ReactNode])[1]}</dd></div>)}</dl>
}
export function Note({ tone = 'info', children, className }: { tone?: 'info' | 'ok' | 'bad'; children: ReactNode; className?: string }) {
  return <div role={tone === 'bad' ? 'alert' : undefined} className={cx('border px-4 py-3 text-[0.95rem]', tone === 'ok' ? 'border-ok/50 text-ok [.paper_&]:text-ok-d' : tone === 'bad' ? 'border-bad/60 text-bad [.paper_&]:text-bad-d' : 'border-line text-ivory/90 [.paper_&]:border-paper-line [.paper_&]:text-paper-mute', className)}>{children}</div>
}
export const Tag = ({ children, tone }: { children: ReactNode; tone?: 'ok' | 'bad' | 'gold' | 'wine' }) => <span className={cx('inline-flex items-center whitespace-nowrap border px-2 py-0.5 text-[0.8125rem] font-semibold leading-snug', tone === 'ok' ? 'border-ok/50 text-ok' : tone === 'bad' ? 'border-bad/60 text-bad' : tone === 'wine' ? 'border-wine-2 bg-wine text-ivory' : tone === 'gold' ? 'border-gold text-gold-2' : 'border-hair text-mute')}>{children}</span>
export function Page({ title, intro, children, back, aside, narrow }: { title: string; intro?: ReactNode; children: ReactNode; back?: { to: string; label: string }; aside?: ReactNode; narrow?: boolean }) {
  return (
    <div className={cx('wrap pb-20 pt-7 desk:pt-10', narrow && '!max-w-4xl')}>
      {back && <A to={back.to} className="mb-4 inline-flex min-h-11 items-center gap-2 text-[0.95rem] text-mute hover:text-ivory"><ArrowLeft size={17} aria-hidden />{back.label}</A>}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4"><div className="max-w-3xl"><h1 className="!text-[clamp(2.3rem,4.6cqw,3.9rem)]">{title}</h1>{intro && <div className="mt-3 max-w-2xl text-[1.05rem] text-mute">{intro}</div>}</div>{aside}</div>
      {children}
    </div>
  )
}
export const Empty = ({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) => <div className="border border-hair px-6 py-14 text-center"><h2 className="!text-[2rem]">{title}</h2><p className="mx-auto mt-3 max-w-md text-mute">{children}</p>{action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}</div>
export function Steps({ steps, at }: { steps: string[]; at: number }) {
  return (
    <ol className="mb-8 flex gap-1.5" aria-label="Progress">
      {steps.map((s, i) => <li key={s} aria-current={i === at ? 'step' : undefined} className="flex-1"><span className={cx('block h-[3px]', i <= at ? 'bg-gold' : 'bg-hair')} /><span className={cx('mt-2 block text-sm leading-tight', i === at ? "font-semibold text-ivory" : "hidden text-mute tab:block")}>{s}</span></li>)}
    </ol>
  )
}
export const Money = ({ n, className, style }: { n: number; className?: string; style?: CSSProperties }) => <span className={cx('num whitespace-nowrap', className)} style={style}>{inr(n)}</span>
export function useBack(fallback: string) { const r = useRouter(); return () => r.go(fallback) }
