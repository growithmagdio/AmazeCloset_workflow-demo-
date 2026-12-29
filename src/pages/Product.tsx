import { useEffect, useState } from 'react'
import { useRouter } from '@/lib/router'
import { useAct, useD } from '@/lib/store'
import { useT } from '@/lib/i18n'
import type { Fit, Mode, Product, Size } from '@/lib/types'
import { addLine, alterDays, atelier, buyCheck, canBuy, canRent, planFromPrefs, purchaseEta, rentCheck, rentPrice, rentalWindow, standardFit, zoneFor } from '@/lib/engine'
import { complements, related } from '@/lib/recommend'
import { inr, longDate, shortDate } from '@/lib/format'
import { isPin } from '@/lib/validators'
import { Area, Btn, Chips, Empty, Field, Note, Page, Qty, RentBuy, Sheet, cx } from '@/ui/kit'
import { AvailabilityCalendar, DemoPrice, DurationPicker, FitForm, Gallery, Grid, PinCheck, RentalTimeline, SizeGuide, SizePicker, WishButton, fitErrors } from '@/components/shop'
import { useConcierge } from '@/components/Concierge'

export function ProductPage({ slug }: { slug: string }) {
  const d = useD(), p = d.products.find((x) => x.slug === slug || x.id === slug)
  if (!p) return <Page title="Piece not found"><Empty title="This piece has left the rail" action={<Btn to="/shop">Browse all collections</Btn>}>It may have been removed in the admin panel.</Empty></Page>
  return <Detail key={p.id} p={p} />
}

function Detail({ p }: { p: Product }) {
  const d = useD(), t = useT(), r = useRouter(), { mutate } = useAct(), chat = useConcierge(), [guide, setGuide] = useState(false)
  const asked = r.q.get('mode'), pref = d.prefs.intent
  const mode: Mode = !canBuy(p) ? 'rent' : !canRent(p) ? 'buy' : asked === 'rent' || asked === 'buy' ? asked : pref === 'buy' ? 'buy' : 'rent'
  const size: Size | '' = p.sizes[0] === 'Free' ? 'Free' : p.sizes.includes(d.prefs.size as Size) ? d.prefs.size : ''
  const setSize = (s: Size) => mutate((x) => { x.prefs.size = s })
  const setMode = (m: Mode) => { mutate((x) => { x.prefs.intent = m }); r.go(`/p/${p.slug}?mode=${m}`, { replace: true, keepScroll: true }) }
  const extras = complements(d, p), more = related(d, p), reviews = d.reviews.filter((x) => x.productId === p.id)
  return (
    <div className="wrap pb-20 pt-6 desk:pt-9">
      <div className="grid gap-8 desk:grid-cols-[1.12fr_1fr] desk:gap-16">
        <Gallery photos={p.images} />
        <div>
          <div className="flex items-start justify-between gap-4"><div><p className="text-[0.95rem] text-mute">{p.category}, {p.colour.toLowerCase()}</p><h1 className="mt-1 !text-[clamp(2.1rem,4cqw,3.3rem)]">{p.name}</h1></div><WishButton p={p} className="!bg-transparent" /></div>
          <p className="mt-3 text-[1.05rem] text-ivory/85">{p.line}.</p>
          {p.commerce === 'both' ? <RentBuy className="mt-6" mode={mode} onChange={setMode} rent={`from ${inr(Math.min(...d.config.durations.map((n) => p.rent[n])))}`} buy={`${inr(p.buyPrice)}${p.buyPriceIsDemo ? ', demo' : ''}`} /> : <p className="mt-5 border-l-0 text-[0.95rem] text-mute">{mode === 'rent' ? 'This piece is available to rent only.' : 'This piece is available to buy only.'}</p>}
          {mode === 'rent' ? <RentPanel p={p} size={size} setSize={setSize} onGuide={() => setGuide(true)} /> : <BuyPanel p={p} size={size} setSize={setSize} onGuide={() => setGuide(true)} />}
          <div className="mt-5 grid grid-cols-2 gap-3"><Btn kind="line" to={`/book-fitting?for=${p.id}`}>{t('Book a Fitting')}</Btn><Btn kind="line" onClick={() => chat.open(p.name)}>{t('Ask a Stylist')}</Btn></div>
          <div className="mt-9 border-t border-hair">
            <Fold title="The piece" open><p>{p.description}</p><p className="mt-3 text-mute">{p.craft}</p></Fold>
            <Fold title="Material and what is included"><p>{p.material}.</p><ul className="mt-3 list-disc space-y-1 pl-5">{p.includes.map((x) => <li key={x}>{x}</li>)}</ul></Fold>
            <Fold title="Care"><p>{mode === 'rent' ? 'Please do not wash, iron or dry-clean. Hang it, keep it dry, and return it as worn. Cleaning is part of the rental.' : 'Specialist dry clean only. Store in the muslin cover, away from direct light and perfume.'}</p></Fold>
            <Fold title="Delivery and pickup"><p>{mode === 'rent' ? `Rentals arrive the day before a 3-day booking begins, and earlier for longer ones. Collect from ${d.config.ateliers.map((a) => a.name).join(' or ')} if you prefer.` : 'Purchases ship after a quality check. Enter your PIN code above for an estimated date.'}</p></Fold>
          </div>
        </div>
      </div>
      {extras.length > 0 && <section className="mt-20" aria-labelledby="look"><h2 id="look">Complete the look</h2><div className="mt-7"><Grid items={extras} /></div></section>}
      <section className="mt-20 grid gap-8 desk:grid-cols-[1fr_1.4fr]" aria-labelledby="rev"><div><h2 id="rev">Reviews</h2><p className="mt-3 max-w-[40ch] text-mute">Only customers who have rented or bought a piece can review it.</p></div>
        {reviews.length ? <ul className="space-y-4">{reviews.map((x, i) => <li key={i} className="card p-5"><p className="font-semibold">{x.rating} out of 5</p><p className="mt-2">{x.text}</p><p className="mt-2 text-sm text-mute">{x.name}, {x.mode === 'rent' ? 'rented' : 'bought'}, {longDate(x.at)}. Written in this demo.</p></li>)}</ul> : <p className="border border-hair p-6 text-mute">No reviews yet. Verified reviews will appear here after launch. We do not show sample reviews as if they were real.</p>}
      </section>
      {more.length > 0 && <section className="mt-20" aria-labelledby="more"><h2 id="more">You may also like</h2><div className="mt-7"><Grid items={more} /></div></section>}
      {guide && <SizeGuide dept={p.dept === 'Menswear' ? 'men' : 'women'} onClose={() => setGuide(false)} />}
    </div>
  )
}
const Fold = ({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) => <details open={open} className="group border-b border-hair"><summary className="flex min-h-[56px] list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">{title}<span aria-hidden className="text-xl text-gold transition-transform group-open:rotate-45">+</span></summary><div className="pb-5 text-ivory/90">{children}</div></details>

interface PanelProps { p: Product; size: Size | ''; setSize: (s: Size) => void; onGuide: () => void }
function RentPanel({ p, size, setSize, onGuide }: PanelProps) {
  const d = useD(), t = useT(), r = useRouter(), { mutate, say } = useAct(), [tried, setTried] = useState(false)
  const { eventDate, duration, fulfil, pin } = d.prefs, now = Date.now()
  const check = size && eventDate ? rentCheck(d, p.id, size, eventDate, duration, now) : null
  const zone = isPin(pin) ? zoneFor(d, pin) : null, pinBlocks = fulfil === 'delivery' && isPin(pin) && !zone?.rent
  const w = eventDate ? rentalWindow(eventDate, duration) : null
  const need = !size ? 'Choose a size to continue.' : !eventDate ? 'Choose your event date to continue.' : check && !check.ok ? check.message : pinBlocks ? 'We do not deliver rentals to this PIN code. Choose atelier pickup to continue.' : ''
  const add = (reserve: boolean) => {
    if (need) return setTried(true)
    const line = mutate((x) => { x.prefs.intent = 'rent'; const l = addLine(x, { mode: 'rent', productId: p.id, size: size as Size, qty: 1, fit: standardFit(), rental: planFromPrefs(x) }); if (reserve) x.checkout.only = [l.id]; return l })
    if (reserve) r.go(`/reserve/${line.id}`); else say(`${p.name} is in your rental bag.`, 'ok', { to: '/bag', cta: 'View bag' })
  }
  return (
    <div className="mt-6 space-y-6 fade" data-panel="rent">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1" data-spot="price"><p className="num text-[2rem] font-bold leading-none" data-testid="rent-price">{inr(rentPrice(p, duration))}</p><p className="text-mute">for {duration} days, plus {inr(p.deposit)} refundable deposit</p></div>
      <SizePicker p={p} value={size} onChange={setSize} onGuide={onGuide} state={(s) => { if (!eventDate) { const n = d.units.filter((u) => u.productId === p.id && u.size === s && u.status === 'active').length; return { ok: n > 0, note: n ? 'choose a date to check' : 'not in the rental wardrobe' } } const c = rentCheck(d, p.id, s, eventDate, duration, now, 0, false); return { ok: c.ok, note: c.ok ? `free for ${longDate(eventDate)}` : 'reserved for this date' } }} />
      <DurationPicker p={p} value={duration} onChange={(n) => mutate((x) => { x.prefs.duration = n })} />
      <div><p className="mb-2 text-[0.925rem] font-semibold">{t('Event date')}</p><AvailabilityCalendar p={p} size={size} duration={duration} value={eventDate} onPick={(v) => mutate((x) => { x.prefs.eventDate = v })} /></div>
      {w && <div className="card p-4 tab:p-5"><RentalTimeline eventDate={eventDate} duration={duration} pickup={fulfil === 'pickup'} />
        {check && (check.ok ? <p className="mt-4 text-center font-semibold text-ok" aria-live="polite" data-testid="available">Free in {size === 'Free' ? 'this piece' : `size ${size}`} for {longDate(eventDate)}</p>
          : <div className="mt-4" role="alert"><p className="text-center text-bad" data-testid="unavailable">{check.message}</p>{check.next && <button type="button" className="lnk mx-auto mt-2 block font-semibold" onClick={() => mutate((x) => { x.prefs.eventDate = check.next! })}>Next free event date: {longDate(check.next)}</button>}</div>)}
      </div>}
      <Chips label="Delivery or pickup" value={fulfil} onChange={(v) => mutate((x) => { x.prefs.fulfil = v as 'delivery' | 'pickup' })} options={[{ value: 'delivery', label: 'Doorstep delivery' }, { value: 'pickup', label: 'Atelier pickup' }]} />
      {fulfil === 'delivery' ? <PinCheck mode="rent" /> : <p className="text-[0.95rem] text-mute">Collect from {atelier(d, d.config.ateliers[0].id).name}, or choose another atelier in the next step.</p>}
      {tried && need && <Note tone="bad">{need}</Note>}
      <div className="grid gap-3 tab:grid-cols-2" data-spot="cta"><Btn onClick={() => add(true)}>{t('Reserve This Look')}</Btn><Btn kind="line" onClick={() => add(false)}>{t('Add to Rental Bag')}</Btn></div>
      <details className="border border-hair px-4"><summary className="flex min-h-12 items-center font-semibold">Rental policy in short</summary><ul className="list-disc space-y-1.5 pb-4 pl-5 text-[0.95rem] text-mute"><li>Deposit released after we inspect the returned garment, less late fees and documented repairs.</li><li>Cancel or move your date up to {d.config.cancelDays} days before delivery for a full refund.</li><li>Late returns cost {inr(d.config.lateFeePerDay)} a day.</li><li>Alterations are reversible. Small wear from a normal evening is covered.</li></ul></details>
    </div>
  )
}
function BuyPanel({ p, size, setSize, onGuide }: PanelProps) {
  const d = useD(), t = useT(), r = useRouter(), { mutate, say } = useAct(), [qty, setQty] = useState(1), [fit, setFit] = useState<Fit>(() => (r.q.get('tailor') === '1' ? { ...standardFit(), type: 'alteration', alterations: ['hem'] } : standardFit())), [open, setOpen] = useState(r.q.get('tailor') === '1'), [tried, setTried] = useState(false)
  const c = size ? buyCheck(d, p.id, size, Date.now()) : null, left = c?.qty ?? 0, pin = d.prefs.pin, zone = isPin(pin) ? zoneFor(d, pin) : null
  useEffect(() => { if (left && qty > left) setQty(left) }, [left, qty])
  const errors = tried ? fitErrors(p, fit) : {}
  const need = !size ? 'Choose a size to continue.' : !left ? `Size ${size} is out of stock.` : ''
  const others = p.sizes.filter((s) => s !== size && buyCheck(d, p.id, s, Date.now()).qty > 0)
  const add = (now: boolean) => {
    setTried(true)
    if (need || Object.keys(fitErrors(p, fit)).length) { if (Object.keys(fitErrors(p, fit)).length) setOpen(true); return }
    mutate((x) => { x.prefs.intent = 'buy'; const l = addLine(x, { mode: 'buy', productId: p.id, size: size as Size, qty, fit }); if (now) x.checkout.only = [l.id] })
    if (now) r.go('/checkout'); else say(`${p.name} is in your bag.`, 'ok', { to: '/bag', cta: 'View bag' })
  }
  return (
    <div className="mt-6 space-y-6 fade" data-panel="buy">
      <div className="flex flex-wrap items-baseline gap-x-4" data-spot="price"><p className="num text-[2rem] font-bold leading-none" data-testid="buy-price">{inr(p.buyPrice)}</p><p className="text-mute">{p.buyPriceIsDemo ? <DemoPrice p={p} /> : 'taxes included'}</p></div>
      <SizePicker p={p} value={size} onChange={setSize} onGuide={onGuide} state={(s) => { const n = buyCheck(d, p.id, s, Date.now()).qty; return { ok: n > 0, note: n > 0 ? `${n} in stock` : 'out of stock' } }} />
      {size && !left && <Note tone="bad"><span data-testid="oos">{c?.sharedHeldUntil ? `The last ${size} is promised to a rental customer until ${longDate(c.sharedHeldUntil)}, so we cannot sell it now.` : `${size === 'Free' ? 'This piece' : `Size ${size}`} is out of stock for purchase.`}</span>{others.length > 0 && <span className="mt-1 block text-ivory">In stock now: {others.map((s) => <button key={s} type="button" className="lnk mr-3 min-h-8 font-semibold" onClick={() => setSize(s)}>Size {s}</button>)}</span>}</Note>}
      {left > 0 && <div className="flex items-center gap-4"><p className="font-semibold">{t('Quantity')}</p><Qty value={qty} max={left} onChange={setQty} /><p className="text-sm text-mute">{left} available</p></div>}
      {p.alterations.length > 0 && <div className="border border-hair"><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[54px] w-full items-center justify-between px-4 text-left font-semibold"><span>Tailoring <span className="font-normal text-mute">{fit.type === 'standard' ? 'none, standard size' : fit.type === 'custom' ? 'custom fit' : `${fit.alterations.length} chosen`}</span></span><span aria-hidden className={cx('text-xl text-gold transition-transform', open && 'rotate-45')}>+</span></button>{open && <div className="px-4 pb-4"><FitForm p={p} mode="buy" fit={fit} onChange={setFit} errors={errors} /></div>}</div>}
      <PinCheck mode="buy" compact />
      {zone?.buy && size && left > 0 && <p className="card p-4" data-testid="eta">Estimated delivery <strong>{longDate(purchaseEta(d, pin, [fit]))}</strong>{alterDays(d, fit) > 0 && `, including ${alterDays(d, fit)} days of tailoring`}{d.prefs.eventDate && (purchaseEta(d, pin, [fit]) < d.prefs.eventDate ? `. In time for ${shortDate(d.prefs.eventDate)}.` : `. This is after your event on ${shortDate(d.prefs.eventDate)}.`)}</p>}
      {tried && need && <Note tone="bad">{need}</Note>}
      <div className="grid gap-3 tab:grid-cols-2" data-spot="cta"><Btn kind="wine" disabled={!!size && !left} onClick={() => add(true)}>{t('Buy Now')}</Btn><Btn kind="line" disabled={!!size && !left} onClick={() => add(false)}>{t('Add to Bag')}</Btn></div>
      <details className="border border-hair px-4"><summary className="flex min-h-12 items-center font-semibold">Returns and exchanges in short</summary><ul className="list-disc space-y-1.5 pb-4 pl-5 text-[0.95rem] text-mute"><li>{d.config.returnDays} days from delivery to ask for a return{d.config.exchangeAllowed && ' or a size exchange'}.</li><li>{d.config.alteredReturnable ? 'Altered pieces can be returned.' : 'Altered pieces cannot be returned, but our tailors can correct the fit.'}</li><li>The piece is yours. Nothing needs to come back unless you ask.</li></ul></details>
    </div>
  )
}

export function ReviewSheet({ productId, name, mode, onClose }: { productId: string; name: string; mode: Mode; onClose: () => void }) {
  const d = useD(), { mutate, say } = useAct(), [rating, setRating] = useState(''), [text, setText] = useState(''), [who, setWho] = useState(d.checkout.contact.name || d.account.name), [bad, setBad] = useState(false)
  return (
    <Sheet title="Write a review" onClose={onClose} foot={<Btn full onClick={() => { if (!rating || !text.trim()) return setBad(true); mutate((x) => { x.reviews.unshift({ productId, rating: Number(rating), text: text.trim(), name: who.trim() || 'Demo customer', at: x.clock, mode }) }); say('Thank you. Your review is on the product page.'); onClose() }}>Post review</Btn>}>
      <p className="mb-5 text-mute">{name}</p><Chips label="Your rating" value={rating} onChange={setRating} options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))} />
      <Area className="mt-5" label="What should others know?" value={text} onChange={(e) => setText(e.target.value)} /><Field className="mt-5" label="Name to show" value={who} onChange={(e) => setWho(e.target.value)} />
      {bad && <Note tone="bad" className="mt-4">Choose a rating and write a few words.</Note>}
    </Sheet>
  )
}
