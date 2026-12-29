import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react'
import { A } from '@/lib/router'
import { useAct, useD } from '@/lib/store'
import { useT } from '@/lib/i18n'
import type { CartLine, Duration, Fit, Mode, Photo, Product, Size } from '@/lib/types'
import { addDays, dayMonth, inr, longDate, monthName, shortDate, weekday } from '@/lib/format'
import { alterCost, alterDays, alterOptions, atelier, buySizes, canBuy, canRent, fitLabel, freeSizes, product, rentCheck, rentPrice, rentalWindow, zoneFor } from '@/lib/engine'
import { SIZE_CHART } from '@/lib/catalog'
import { isPin, pinMsg } from '@/lib/validators'
import { Area, Chips, Field, Img, Note, Sheet, Tick, cx } from '@/ui/kit'

export const DemoPrice = ({ p }: { p: Product }) => (p.buyPriceIsDemo ? <span className="text-sm font-normal text-mute [.paper_&]:text-paper-mute">demo price</span> : null)
export const pdp = (p: Product, mode?: Mode) => `/p/${p.slug}${mode ? `?mode=${mode}` : ''}`

export function WishButton({ p, className }: { p: Product; className?: string }) {
  const d = useD(), { mutate, say } = useAct(), on = d.wishlist.includes(p.id)
  return <button type="button" aria-pressed={on} aria-label={`${on ? 'Remove' : 'Save'} ${p.name} ${on ? 'from' : 'to'} wishlist`} className={cx('grid size-11 place-items-center bg-ink/75 text-ivory hover:text-gold-2', className)} onClick={() => { mutate((x) => { x.wishlist = on ? x.wishlist.filter((i) => i !== p.id) : [p.id, ...x.wishlist] }); say(on ? 'Removed from your wishlist.' : 'Saved to your wishlist.', 'ok', on ? undefined : { to: '/wishlist', cta: 'View' }) }}><Heart size={20} fill={on ? 'currentColor' : 'none'} className={on ? 'text-gold-2' : ''} /></button>
}

export function ProductCard({ p, mode, eager, compact }: { p: Product; mode?: Mode | null; eager?: boolean; compact?: boolean }) {
  const d = useD(), t = useT(), { eventDate, duration } = d.prefs
  const showRent = canRent(p) && mode !== 'buy', showBuy = canBuy(p) && mode !== 'rent'
  const free = showRent && eventDate ? freeSizes(d, p, eventDate, duration) : null
  const stock = showBuy && !showRent ? buySizes(d, p) : null
  const img = p.images[0], alt = p.images[1]
  const link = pdp(p, mode ?? (p.commerce === 'buy' ? 'buy' : p.commerce === 'rent' ? 'rent' : undefined))
  return (
    <article className="group relative flex flex-col" data-product={p.id}>
      <div className="relative overflow-hidden">
        <A to={link} aria-label={p.name} tabIndex={-1}>
          <Img src={img.src} alt={img.alt} pos={img.pos} eager={eager} className="aspect-[3/4] w-full" />
          {alt && <img src={alt.src} alt="" loading="lazy" className="absolute inset-0 hidden size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 desk:block" />}
        </A>
        <WishButton p={p} className="absolute right-0 top-0" />
        <span className="absolute bottom-0 left-0 bg-ink/85 px-2.5 py-1 text-[0.8125rem] font-semibold">{p.commerce === 'both' ? 'Rent or buy' : p.commerce === 'rent' ? 'Rent only' : 'Buy only'}</span>
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <h3 className="!text-[1.35rem] !leading-[1.15]"><A to={link} className="hover:text-gold-2">{p.name}</A></h3>
        <div className="mt-1.5 space-y-0.5 text-[0.95rem]">
          {showRent && <p className="num"><strong>{inr(rentPrice(p, duration))}</strong> <span className="text-mute">to rent, {duration} days</span></p>}
          {showBuy && <p className="num"><strong>{inr(p.buyPrice)}</strong> <span className="text-mute">to buy{p.buyPriceIsDemo && ', demo price'}</span></p>}
        </div>
        {!compact && (
          <p className="mt-2 text-sm text-mute">
            {p.sizes[0] === 'Free' ? 'One size' : `Sizes ${p.sizes.join(', ')}`}
            {free && (free.length ? <span className="block text-ok">{free[0] === 'Free' ? 'Free' : `${free.join(', ')} free`} for {dayMonth(eventDate)}</span> : <span className="block text-bad">Reserved for {dayMonth(eventDate)}</span>)}
            {stock && (stock.length ? <span className="block text-ok">{stock[0] === 'Free' ? 'In stock' : `In stock: ${stock.join(', ')}`}</span> : <span className="block text-bad">Out of stock</span>)}
          </p>
        )}
        {!compact && showRent && !eventDate && <A to={pdp(p, 'rent')} className="lnk mt-auto inline-flex min-h-11 items-center pt-1 text-[0.95rem] font-semibold">{t('Check availability')}</A>}
      </div>
    </article>
  )
}
export const Grid = ({ items, mode, cols = 4 }: { items: Product[]; mode?: Mode | null; cols?: 3 | 4 }) => <div className={cx('grid grid-cols-2 gap-x-3 gap-y-9 tab:gap-x-5', cols === 4 ? 'tab:grid-cols-3 desk:grid-cols-4' : 'tab:grid-cols-3')}>{items.map((p, i) => <ProductCard key={p.id} p={p} mode={mode} eager={i < 4} />)}</div>

export function Gallery({ photos }: { photos: Photo[] }) {
  const [i, set] = useState(0), p = photos[Math.min(i, photos.length - 1)], [zoom, setZoom] = useState(false)
  const step = (n: number) => set((i + n + photos.length) % photos.length)
  return (
    <div className="desk:sticky desk:top-[150px]" data-spot="gallery">
      <div className="flex flex-col gap-3 desk:flex-row-reverse">
        <div className="relative flex-1" onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}>
          <button type="button" className="block w-full cursor-zoom-in" aria-label={`Enlarge photo: ${p.view}`} onClick={() => setZoom(true)}><Img key={p.src} src={p.src} alt={p.alt} eager className="fade aspect-[4/5] max-h-[calc(var(--sh)*0.78)] w-full desk:aspect-[3/4]" /></button>
          {photos.length > 1 && <><button type="button" aria-label="Previous photo" onClick={() => step(-1)} className="absolute left-0 top-1/2 grid size-12 -translate-y-1/2 place-items-center bg-ink/70 hover:bg-ink"><ChevronLeft /></button><button type="button" aria-label="Next photo" onClick={() => step(1)} className="absolute right-0 top-1/2 grid size-12 -translate-y-1/2 place-items-center bg-ink/70 hover:bg-ink"><ChevronRight /></button></>}
          <p className="absolute bottom-0 left-0 bg-ink/85 px-3 py-1.5 text-sm">{p.view}</p>
        </div>
        {photos.length > 1 && <ul className="flex gap-2 desk:w-[78px] desk:flex-col">{photos.map((x, n) => <li key={x.src}><button type="button" aria-label={`Show photo: ${x.view}`} aria-pressed={n === i} onClick={() => set(n)} className={cx('block border-2', n === i ? 'border-gold' : 'border-transparent opacity-70 hover:opacity-100')}><Img src={x.src} alt="" className="aspect-[3/4] w-[64px] desk:w-[74px]" /></button></li>)}</ul>}
      </div>
      {zoom && <Sheet title={p.view} onClose={() => setZoom(false)} wide><Img src={p.src} alt={p.alt} eager className="w-full" /></Sheet>}
    </div>
  )
}

/** Shows which event dates work for one size, with preparation and cleaning days already counted. */
export function AvailabilityCalendar({ p, size, duration, value, onPick, extraPrep = 0 }: { p: Product; size: Size | ''; duration: Duration; value: string; onPick: (iso: string) => void; extraPrep?: number }) {
  const d = useD()
  const base = value || addDays(d.clock, 7)
  const [ym, setYm] = useState(() => base.slice(0, 7))
  const first = ym + '-01', [y, m] = ym.split('-').map(Number)
  const shift = (n: number) => { const t = new Date(Date.UTC(y, m - 1 + n, 1)); setYm(t.toISOString().slice(0, 7)) }
  const days = useMemo(() => {
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
    return Array.from({ length: count }, (_, i) => { const iso = addDays(first, i), c = size ? rentCheck(d, p.id, size, iso, duration, Date.now(), extraPrep, false) : null; return { iso, ok: c ? c.ok : iso >= d.clock, why: c && !c.ok ? c.code : '' } })
  }, [d, p.id, size, duration, first, extraPrep]) // eslint-disable-line
  const win = value ? rentalWindow(value, duration) : null
  return (
    <div className="border border-hair p-3 tab:p-4" data-spot="calendar">
      <div className="flex items-center justify-between"><button type="button" aria-label="Previous month" disabled={ym <= d.clock.slice(0, 7)} onClick={() => shift(-1)} className="grid size-11 place-items-center disabled:opacity-30"><ChevronLeft size={20} /></button><p className="font-semibold" aria-live="polite">{monthName(m - 1)} {y}</p><button type="button" aria-label="Next month" onClick={() => shift(1)} className="grid size-11 place-items-center"><ChevronRight size={20} /></button></div>
      <div className="mt-1 grid grid-cols-7 text-center text-sm">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((x) => <span key={x} className="py-1 text-mute">{x}</span>)}
        {Array.from({ length: weekday(first) }, (_, i) => <span key={'x' + i} />)}
        {days.map((x) => {
          const on = x.iso === value, inWin = win && x.iso >= win.from && x.iso <= win.to
          return <button key={x.iso} type="button" disabled={!x.ok && !on} aria-pressed={on} aria-label={`${longDate(x.iso)}, ${x.ok ? 'available' : x.why === 'booked' ? 'reserved' : 'not available'}`} onClick={() => onPick(x.iso)}
            className={cx('num relative grid h-11 place-items-center text-[0.95rem]', on ? 'bg-gold font-bold text-[#1a1410]' : inWin ? 'bg-gold/20' : x.ok ? 'hover:bg-cocoa-2' : 'text-[#7d7268] line-through')}>{Number(x.iso.slice(8))}</button>
        })}
      </div>
      <p className="mt-2 text-sm text-mute">{size ? `Dates shown for ${size === 'Free' ? 'this piece' : `size ${size}`}. Struck-through dates are reserved, being cleaned, or too soon.` : 'Choose a size to see its reserved dates.'}</p>
    </div>
  )
}
/** Delivery, event, return: the three dates that matter, drawn to the length of the rental. */
export function RentalTimeline({ eventDate, duration, pickup, paper }: { eventDate: string; duration: Duration; pickup?: boolean; paper?: boolean }) {
  const w = rentalWindow(eventDate, duration)
  const pts = [{ l: pickup ? 'Collect' : 'Delivery', d: w.from }, { l: 'Event', d: eventDate }, { l: 'Return', d: w.to }]
  return (
    <div className="relative" data-spot="timeline">
      <span aria-hidden className={cx('absolute left-[16%] right-[16%] top-[9px] h-px', paper ? 'bg-wine/40' : 'bg-gold/60')} />
      <ol className="relative grid grid-cols-3 text-center">{pts.map((x, i) => <li key={x.l}><span aria-hidden className={cx('mx-auto block size-[19px] rounded-full border-[5px]', i === 1 ? 'border-gold bg-wine' : paper ? 'border-ivory bg-wine' : 'border-ink bg-gold')} /><span className={cx('mt-2 block text-sm', paper ? 'text-paper-mute' : 'text-mute')}>{x.l}</span><span className="num block font-semibold">{shortDate(x.d)}</span></li>)}</ol>
    </div>
  )
}

export function SizePicker({ p, value, onChange, state, onGuide }: { p: Product; value: Size | ''; onChange: (s: Size) => void; state: (s: Size) => { ok: boolean; note: string }; onGuide?: () => void }) {
  const t = useT()
  if (p.sizes[0] === 'Free') return <p className="text-[0.95rem]"><strong>{t('Size')}:</strong> one size</p>
  return (
    <div data-spot="size">
      <div className="mb-2 flex items-center justify-between"><p className="text-[0.925rem] font-semibold" id={'sz-' + p.id}>{t('Size')}</p>{onGuide && <button type="button" className="lnk text-[0.925rem]" onClick={onGuide}>{t('Size guide')}</button>}</div>
      <div role="radiogroup" aria-labelledby={'sz-' + p.id} className="flex flex-wrap gap-2">
        {p.sizes.map((s) => { const x = state(s); return <button key={s} type="button" role="radio" aria-checked={value === s} aria-label={`Size ${s}, ${x.note}`} onClick={() => onChange(s)} className={cx('chip !min-w-[62px] flex-col !gap-0', !x.ok && value !== s && 'opacity-55')}><span className={cx('font-semibold', !x.ok && 'line-through')}>{s}</span></button> })}
      </div>
      {value && <p className={cx('mt-2 text-sm', state(value).ok ? 'text-ok' : 'text-bad')} aria-live="polite">Size {value}: {state(value).note}</p>}
    </div>
  )
}
export function SizeGuide({ dept, onClose }: { dept: 'women' | 'men'; onClose?: () => void }) {
  const head = dept === 'women' ? ['Size', 'Bust', 'Waist', 'Hip'] : ['Size', 'Chest', 'Waist', 'Shoulder']
  const table = (
    <div><table className="num w-full text-left"><caption className="sr-only">{dept === 'women' ? 'Womenswear' : 'Menswear'} sizes in inches</caption><thead><tr>{head.map((h) => <th key={h} scope="col" className="border-b border-line py-2 text-sm font-semibold text-mute">{h}</th>)}</tr></thead><tbody>{SIZE_CHART[dept].map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={cx('border-b border-hair py-2.5', !i && 'font-bold')}>{c}{i ? '″' : ''}</td>)}</tr>)}</tbody></table>
      <p className="mt-4 text-sm text-mute">Body measurements in inches, for this demo. Between two sizes, choose the larger one; it is simpler to take a garment in than to let it out.</p></div>
  )
  return onClose ? <Sheet title="Size guide" onClose={onClose}>{table}</Sheet> : table
}

const MEASURES = { women: [['bust', 'Bust'], ['waist', 'Waist'], ['hip', 'Hip'], ['height', 'Height with heels']], men: [['chest', 'Chest'], ['waist', 'Waist'], ['shoulder', 'Shoulder'], ['height', 'Height']] } as const
/** Standard size, a listed alteration, or a custom fit that staff must confirm. */
export function FitForm({ p, mode, fit, onChange, errors = {} }: { p: Product; mode: Mode; fit: Fit; onChange: (f: Fit) => void; errors?: Record<string, string> }) {
  const d = useD(), all = alterOptions(d, p, mode), opts = all.filter((a) => a.id !== 'custom'), custom = all.find((a) => a.id === 'custom')
  if (!all.length) return <Note>This piece comes in one size and does not need a fitting.</Note>
  const pick = (type: Fit['type']) => onChange({ ...fit, type, alterations: type === 'custom' ? ['custom'] : type === 'alteration' ? fit.alterations.filter((x) => x !== 'custom') : [] })
  const box = (type: Fit['type'], title: string, text: string, tag: string) => (
    <button type="button" role="radio" aria-checked={fit.type === type} onClick={() => pick(type)} className={cx('w-full border p-4 text-left transition-colors', fit.type === type ? 'border-gold bg-gold/10' : 'border-hair hover:border-gold/60')}>
      <span className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="text-[1.05rem] font-bold">{title}</span><span className={cx('text-sm font-semibold', type === 'custom' ? 'text-gold-2' : 'text-ok')}>{tag}</span></span><span className="mt-1 block text-[0.95rem] text-mute">{text}</span>
    </button>
  )
  const dept = p.dept === 'Menswear' ? 'men' : 'women'
  return (
    <div className="space-y-3" data-spot="fit">
      <div role="radiogroup" aria-label="Fit" className="space-y-3">
        {box('standard', 'Standard size', 'Wear it as cut. No measurements needed.', 'Confirmed at once')}
        {opts.length > 0 && box('alteration', 'Small alterations', mode === 'rent' ? 'Reversible stitching by our tailors. The garment is never cut.' : 'Finished by our tailors before dispatch.', 'Confirmed at once')}
        {custom && box('custom', 'Custom fit', 'Our tailors review your measurements and confirm within one working day.', 'Needs staff confirmation')}
      </div>
      {fit.type === 'alteration' && <fieldset className="card rise p-4"><legend className="sr-only">Alterations</legend>{opts.map((a) => <Tick key={a.id} checked={fit.alterations.includes(a.id)} onChange={(v) => onChange({ ...fit, alterations: v ? [...fit.alterations, a.id] : fit.alterations.filter((x) => x !== a.id) })}>{a.label} <span className="num text-mute">{inr(a.price)}, adds {a.days} {a.days === 1 ? 'day' : 'days'}</span></Tick>)}{errors.alterations && <p role="alert" className="text-sm text-bad">{errors.alterations}</p>}</fieldset>}
      {fit.type !== 'standard' && (
        <div className="card rise space-y-4 p-4">
          <p className="text-[0.95rem] text-mute">{fit.type === 'custom' ? `A custom fit needs these four measurements, in inches. ${inr(custom!.price)}, adds ${custom!.days} days.` : 'Measurements help our tailors, but you can leave them blank and confirm at a fitting.'}</p>
          <div className="grid grid-cols-2 gap-4">{MEASURES[dept].map(([k, l]) => <Field key={k} label={`${l} (in)`} optional={fit.type !== 'custom'} inputMode="decimal" value={fit.measurements[k] ?? ''} error={errors[k]} onChange={(e) => onChange({ ...fit, measurements: { ...fit.measurements, [k]: e.target.value.replace(/[^\d.]/g, '') } })} />)}</div>
          <Area label="Note for the tailor" optional value={fit.note} onChange={(e) => onChange({ ...fit, note: e.target.value })} placeholder="For example: I will wear 3-inch heels" />
        </div>
      )}
      {mode === 'buy' && fit.type !== 'standard' && !d.config.alteredReturnable && <Note>Altered pieces take longer to arrive and cannot be returned or exchanged.</Note>}
    </div>
  )
}
export function fitErrors(p: Product, fit: Fit): Record<string, string> {
  const e: Record<string, string> = {}
  if (fit.type === 'alteration' && !fit.alterations.length) e.alterations = 'Choose at least one alteration, or switch to standard size.'
  if (fit.type === 'custom') for (const [k, l] of MEASURES[p.dept === 'Menswear' ? 'men' : 'women']) { const n = Number(fit.measurements[k]); if (!n) e[k] = `Enter ${l.toLowerCase()}.`; else if (n < 12 || n > 84) e[k] = 'Check this measurement in inches.' }
  return e
}

export function PinCheck({ mode, compact }: { mode: Mode; compact?: boolean }) {
  const d = useD(), { mutate } = useAct(), pin = d.prefs.pin
  const z = isPin(pin) ? zoneFor(d, pin) : null, ok = z && (mode === 'rent' ? z.rent : z.buy)
  return (
    <div data-spot="pin">
      <Field label="Delivery PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" placeholder="600041" value={pin} onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); mutate((x) => { x.prefs.pin = v }) }} error={pin.length === 6 && !isPin(pin) ? pinMsg : undefined} />
      {isPin(pin) && <p aria-live="polite" className={cx('mt-2 text-sm', ok ? 'text-ok' : 'text-bad')}>{ok ? `We deliver ${mode === 'rent' ? 'rentals' : 'purchases'} to ${z!.city}${compact ? '' : `, usually ${z!.days} ${z!.days === 1 ? 'day' : 'days'} in transit`}.` : z && mode === 'rent' ? `We deliver purchases to ${z.city}, but not rentals yet. You can collect a rental from an atelier.` : 'We do not deliver to this PIN code yet. You can collect from an atelier.'}</p>}
    </div>
  )
}
export function DurationPicker({ p, value, onChange }: { p?: Product; value: Duration; onChange: (n: Duration) => void }) {
  const d = useD(), t = useT()
  return <Chips label={t('Rental duration')} value={String(value)} onChange={(v) => onChange(Number(v) as Duration)} options={d.config.durations.map((n) => ({ value: String(n), label: <span className="num">{n} days{p && <span className="opacity-80">, {inr(rentPrice(p, n))}</span>}</span> }))} />
}
export function LineMeta({ l }: { l: CartLine }) {
  const d = useD(), p = product(d, l.productId), w = l.rental ? rentalWindow(l.rental.eventDate, l.rental.duration) : null
  return (
    <ul className="num mt-1 space-y-0.5 text-[0.95rem] text-mute">
      <li>{l.size === 'Free' ? 'One size' : `Size ${l.size}`}{l.fit.type !== 'standard' && `, ${fitLabel(d, l.fit).toLowerCase()} (${inr(alterCost(d, l.fit))}, ${alterDays(d, l.fit)} days)`}</li>
      {l.rental && w && <><li>Event {longDate(l.rental.eventDate)}, {l.rental.duration} days</li><li>{l.rental.fulfil === 'pickup' ? `Collect from ${atelier(d, l.rental.atelierId).name}` : 'Delivered'} {shortDate(w.from)}, return {shortDate(w.to)}</li><li>Refundable deposit {inr(p.deposit)}</li></>}
    </ul>
  )
}
