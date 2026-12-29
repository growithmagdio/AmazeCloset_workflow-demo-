import { useEffect, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import { A, useRouter } from '@/lib/router'
import { useAct, useD, useNow } from '@/lib/store'
import { useT } from '@/lib/i18n'
import type { CartLine, Duration, Fulfil, PayMethod, PayOutcome } from '@/lib/types'
import { alterCost, alterDays, atelier, checkLines, checkoutLines, fitLabel, holdLines, lineUnit, pay, product, purchaseEta, releaseHold, rentCheck, rentalWindow, totalsFor, zoneFor, buyCheck, findOrder, fitLabel as label } from '@/lib/engine'
import { inr, longDate, plural, shortDate } from '@/lib/format'
import { PRIYA, PRIYA_HOME } from '@/lib/seed'
import { emailMsg, isEmail, isPhone, isPin, phoneMsg, pinMsg } from '@/lib/validators'
import { Btn, Chips, Empty, Field, Img, Note, Page, Qty, Rows, Select, Steps, Tick, cx } from '@/ui/kit'
import { AvailabilityCalendar, DurationPicker, FitForm, LineMeta, RentalTimeline, SizeGuide, SizePicker, fitErrors, pdp } from '@/components/shop'
import { useConcierge } from '@/components/Concierge'

/* ------------------------------------------------ reserve: fit, then dates ------------------------------------ */
export function ReservePage({ lineId }: { lineId: string }) {
  const d = useD(), r = useRouter(), { mutate } = useAct(), l = d.cart.find((x) => x.id === lineId), step = r.q.get('step') === '2' ? 1 : 0, [tried, setTried] = useState(false), [guide, setGuide] = useState(false)
  if (!l?.rental) return <Page title="Reservation"><Empty title="Choose a piece to reserve" action={<Btn to="/shop?mode=rent">Browse rentals</Btn>}>This reservation is no longer in your bag.</Empty></Page>
  const p = product(d, l.productId), errs = fitErrors(p, l.fit), extra = alterDays(d, l.fit), now = Date.now()
  const c = rentCheck(d, p.id, l.size, l.rental.eventDate, l.rental.duration, now, extra)
  const edit = (f: (x: CartLine) => void) => mutate((x) => f(x.cart.find((y) => y.id === lineId)!))
  const zone = isPin(d.prefs.pin) ? zoneFor(d, d.prefs.pin) : null, zoneBad = l.rental.fulfil === 'delivery' && isPin(d.prefs.pin) && !zone?.rent
  return (
    <Page title={step ? 'Dates and delivery' : 'Size and fit'} back={step ? { to: `/reserve/${lineId}`, label: 'Size and fit' } : { to: pdp(p, 'rent'), label: p.name }}>
      <Steps steps={['Size and fit', 'Dates and delivery', 'Your details', 'Payment']} at={step} />
      <div className="grid gap-8 desk:grid-cols-[1.35fr_1fr] desk:gap-14">
        <div className="space-y-7 fade" key={step}>
          {step === 0 ? <>
            <SizePicker p={p} value={l.size} onChange={(s) => { edit((x) => { x.size = s }); mutate((x) => { x.prefs.size = s }) }} onGuide={() => setGuide(true)} state={(s) => { const k = rentCheck(d, p.id, s, l.rental!.eventDate, l.rental!.duration, now, extra, false); return { ok: k.ok, note: k.ok ? `free for ${longDate(l.rental!.eventDate)}` : 'reserved for this date' } }} />
            <div><h2 className="mb-3 !text-[1.7rem]">How should it fit?</h2><FitForm p={p} mode="rent" fit={l.fit} errors={tried ? errs : {}} onChange={(f) => edit((x) => { x.fit = f })} /></div>
            <Note>Not sure? <A to={`/book-fitting?for=${p.id}&back=${encodeURIComponent(`/reserve/${lineId}`)}`} className="lnk">Book an atelier or video fitting</A>. Your reservation stays in your bag while you do.</Note>
          </> : <>
            <DurationPicker p={p} value={l.rental.duration} onChange={(n: Duration) => { edit((x) => { x.rental!.duration = n }); mutate((x) => { x.prefs.duration = n }) }} />
            <AvailabilityCalendar p={p} size={l.size} duration={l.rental.duration} extraPrep={extra} value={l.rental.eventDate} onPick={(v) => { edit((x) => { x.rental!.eventDate = v }); mutate((x) => { x.prefs.eventDate = v }) }} />
            <Chips label="Delivery or pickup" value={l.rental.fulfil} onChange={(v) => { edit((x) => { x.rental!.fulfil = v as Fulfil }); mutate((x) => { x.prefs.fulfil = v as Fulfil }) }} options={[{ value: 'delivery', label: 'Doorstep delivery' }, { value: 'pickup', label: 'Atelier pickup' }]} />
            {l.rental.fulfil === 'pickup' ? <Select label="Atelier" value={l.rental.atelierId} onChange={(e) => edit((x) => { x.rental!.atelierId = e.target.value })} hint={atelier(d, l.rental.atelierId).hours}>{d.config.ateliers.map((a) => <option key={a.id} value={a.id}>{a.name}, {a.area}</option>)}</Select>
              : <Field label="Delivery PIN code" inputMode="numeric" maxLength={6} value={d.prefs.pin} onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); mutate((x) => { x.prefs.pin = v; if (isPin(v)) x.checkout.address.pin = v }) }} error={zoneBad ? 'We do not deliver rentals here yet. Choose atelier pickup instead.' : undefined} hint={zone ? `We deliver to ${zone.city}.` : 'You can add this at checkout.'} />}
          </>}
        </div>
        <aside className="paper h-fit p-5 tab:p-7 desk:sticky desk:top-[160px]">
          <div className="flex gap-4"><Img src={p.images[0].src} alt={p.images[0].alt} pos={p.images[0].pos} className="aspect-[3/4] w-[88px]" /><div><h2 className="!text-[1.55rem]">{p.name}</h2><p className="mt-1 text-paper-mute">Size {l.size}, {fitLabel(d, l.fit).toLowerCase()}</p></div></div>
          <div className="my-6"><RentalTimeline paper eventDate={l.rental.eventDate} duration={l.rental.duration} pickup={l.rental.fulfil === 'pickup'} /></div>
          <Rows rows={[['Rental charge', inr(lineUnit(d, l))], alterCost(d, l.fit) > 0 && ['Fitting', inr(alterCost(d, l.fit))], ['Refundable deposit', inr(p.deposit)]]} />
          <p className="mt-3 text-sm text-paper-mute">We hold the garment from {c.ok ? shortDate(c.blockFrom) : 'the preparation date'} for pressing{extra > 0 && `, ${extra} days of tailoring`} and dispatch, and keep {d.config.cleaningBuffer} days after your return for cleaning.</p>
          {c.ok ? <Note tone="ok" className="mt-4">{l.fit.type === 'custom' ? `Size ${l.size} is free. Your custom fit still needs a tailor’s confirmation after booking.` : `Size ${l.size} is free for these dates.`}</Note>
            : <Note tone="bad" className="mt-4">{c.message}{c.next && <button type="button" className="lnk mt-1 block font-semibold" onClick={() => edit((x) => { x.rental!.eventDate = c.next! })}>Use {longDate(c.next)} instead</button>}</Note>}
          <Btn full className="mt-5" kind="wine" onClick={() => { setTried(true); if (Object.keys(errs).length || !c.ok || (step && zoneBad)) return; if (step) { mutate((x) => { x.checkout.only = [lineId] }); r.go('/checkout') } else r.go(`/reserve/${lineId}?step=2`) }}>{step ? 'Continue to your details' : 'Continue to dates'}</Btn>
          {tried && step === 0 && Object.keys(errs).length > 0 && <p role="alert" className="mt-2 text-sm text-bad-d">Complete the highlighted fitting details first.</p>}
        </aside>
      </div>
      {guide && <SizeGuide dept={p.dept === 'Menswear' ? 'men' : 'women'} onClose={() => setGuide(false)} />}
    </Page>
  )
}

/* ------------------------------------------------ shopping bag ------------------------------------------------ */
export function Summary({ lines, express, children, title = 'Summary' }: { lines: CartLine[]; express?: boolean; children?: React.ReactNode; title?: string }) {
  const d = useD(), t = useT(), s = totalsFor(d, lines, express)
  return (
    <aside className="paper h-fit p-5 tab:p-7 desk:sticky desk:top-[160px]" data-spot="summary">
      <h2 className="!text-[1.8rem]">{title}</h2>
      <Rows className="mt-3" rows={[
        s.rentSubtotal > 0 && ['Rental subtotal', <span data-testid="t-rent">{inr(s.rentSubtotal)}</span>], s.buySubtotal > 0 && ['Purchase subtotal', <span data-testid="t-buy">{inr(s.buySubtotal)}</span>],
        s.alterations > 0 && ['Fitting and alterations', inr(s.alterations)], ['Delivery', s.delivery ? inr(s.delivery) : 'Free'], s.discount > 0 && [`Purchase discount, ${d.config.purchaseDiscountPct}%`, inr(-s.discount)],
        s.taxAdded > 0 ? [`Taxes, ${d.config.taxRate}% demo rate`, inr(s.taxAdded)] : [`Taxes included, ${d.config.taxRate}% demo rate`, inr(s.taxIncluded)], s.deposits > 0 && [<span>{t('Refundable deposit')}</span>, <span data-testid="t-deposit">{inr(s.deposits)}</span>],
      ]} />
      <div className="mt-2 flex items-baseline justify-between border-t-2 border-[#1d1814] pt-3 text-[1.2rem] font-bold"><span>{t('Total payable')}</span><span className="num" data-testid="t-total">{inr(s.total)}</span></div>
      {s.deposits > 0 && <p className="mt-2 text-sm text-paper-mute">{inr(s.deposits)} of this is a deposit, returned after the garment is inspected, less any late fee or documented repair.</p>}
      {children}
    </aside>
  )
}
export function BagPage() {
  const d = useD(), t = useT(), r = useRouter(), { mutate, say } = useAct()
  const issues = checkLines(d, d.cart, Date.now()), rent = d.cart.filter((l) => l.mode === 'rent'), buy = d.cart.filter((l) => l.mode === 'buy')
  const drop = (id: string, wish?: boolean) => mutate((x) => { const l = x.cart.find((y) => y.id === id)!; x.cart = x.cart.filter((y) => y.id !== id); if (wish && !x.wishlist.includes(l.productId)) x.wishlist.unshift(l.productId) })
  if (!d.cart.length) return <Page title={t('Your bag')}><Empty title="Nothing here yet" action={<><Btn to="/shop?mode=rent">{t('Rent an Outfit')}</Btn><Btn kind="wine" to="/shop?mode=buy">{t('Buy an Outfit')}</Btn></>}>Rentals and purchases can share one bag and one checkout.</Empty></Page>
  const line = (l: CartLine) => {
    const p = product(d, l.productId), bad = issues.find((i) => i.lineId === l.id)
    return (
      <li key={l.id} className="grid grid-cols-[92px_1fr] gap-4 border-b border-hair py-5 tab:grid-cols-[116px_1fr_auto]" data-line={l.mode}>
        <A to={pdp(p, l.mode)}><Img src={p.images[0].src} alt={p.images[0].alt} pos={p.images[0].pos} className="aspect-[3/4] w-full" /></A>
        <div><h3><A to={pdp(p, l.mode)} className="hover:text-gold-2">{p.name}</A></h3><LineMeta l={l} />
          {l.mode === 'buy' && <div className="mt-3"><Qty value={l.qty} max={Math.max(l.qty, buyCheck(d, l.productId, l.size, Date.now()).qty)} onChange={(n) => mutate((x) => { x.cart.find((y) => y.id === l.id)!.qty = n })} /></div>}
          {bad && <Note tone="bad" className="mt-3">{bad.message}{bad.next && l.rental && <button type="button" className="lnk mt-1 block font-semibold" onClick={() => mutate((x) => { x.cart.find((y) => y.id === l.id)!.rental!.eventDate = bad.next! })}>Move to {longDate(bad.next)}</button>}</Note>}
          <div className="mt-2 flex flex-wrap gap-x-5 text-[0.95rem]"><button type="button" className="lnk min-h-11" onClick={() => r.go(l.mode === 'rent' ? `/reserve/${l.id}` : pdp(p, 'buy'))}>Edit</button><button type="button" className="lnk min-h-11" onClick={() => { drop(l.id, true); say('Moved to your wishlist.') }}>Move to wishlist</button><button type="button" className="lnk min-h-11" onClick={() => { drop(l.id); say(`${p.name} removed.`) }}>Remove</button></div></div>
        <p className="num col-start-2 text-[1.1rem] font-bold tab:col-start-3 tab:text-right">{inr(lineUnit(d, l) * l.qty)}{l.qty > 1 && <span className="block text-sm font-normal text-mute">{inr(lineUnit(d, l))} each</span>}</p>
      </li>
    )
  }
  return (
    <Page title={t('Your bag')} intro={rent.length && buy.length ? 'Rentals and purchases are paid for together, then delivered and tracked separately.' : undefined}>
      <div className="grid gap-10 desk:grid-cols-[1.6fr_1fr] desk:gap-14">
        <div>
          {rent.length > 0 && <section aria-labelledby="b-rent" data-spot="bag-rent"><h2 id="b-rent" className="border-b border-gold pb-3 !text-[1.7rem]">{t('Items to rent')} <span className="text-mute">({rent.length})</span></h2><ul>{rent.map(line)}</ul></section>}
          {buy.length > 0 && <section aria-labelledby="b-buy" className={cx(rent.length > 0 && 'mt-10')} data-spot="bag-buy"><h2 id="b-buy" className="border-b-2 border-wine-2 pb-3 !text-[1.7rem]">{t('Items to buy')} <span className="text-mute">({buy.length})</span></h2><ul>{buy.map(line)}</ul></section>}
        </div>
        <Summary lines={d.cart}><Btn full kind="wine" className="mt-5" disabled={issues.length > 0} onClick={() => { mutate((x) => { x.checkout.only = null }); r.go('/checkout') }}>{t('Checkout')}</Btn>{issues.length > 0 && <p role="alert" className="mt-3 text-sm text-bad-d">Fix the {plural(issues.length, 'item')} marked in red to continue.</p>}<p className="mt-3 text-center text-sm text-paper-mute">No account needed.</p></Summary>
      </div>
    </Page>
  )
}

/* ------------------------------------------------ checkout ---------------------------------------------------- */
export function CheckoutPage() {
  const d = useD(), t = useT(), r = useRouter(), { mutate, say } = useAct(), lines = checkoutLines(d), co = d.checkout, [tried, setTried] = useState(false), form = useRef<HTMLDivElement>(null)
  if (!lines.length) return <Page title={t('Checkout')}><Empty title="Your bag is empty" action={<Btn to="/shop">{t('Explore all collections')}</Btn>}>Add a rental or a purchase to check out.</Empty></Page>
  const rent = lines.filter((l) => l.mode === 'rent'), buy = lines.filter((l) => l.mode === 'buy'), express = co.buyFulfil === 'express'
  const needAddress = buy.length > 0 || rent.some((l) => l.rental!.fulfil === 'delivery')
  const pin = co.address.pin || d.prefs.pin, zone = isPin(pin) ? zoneFor(d, pin) : null
  const rentZoneBad = rent.some((l) => l.rental!.fulfil === 'delivery') && isPin(pin) && !zone?.rent, buyZoneBad = buy.length > 0 && isPin(pin) && !zone?.buy
  const E: Record<string, string> = {}
  if (co.contact.name.trim().length < 2) E.name = 'Enter the name for this booking.'
  if (!isPhone(co.contact.phone)) E.phone = phoneMsg
  if (co.contact.email && !isEmail(co.contact.email)) E.email = emailMsg
  if (needAddress) { if (!co.address.line1.trim()) E.line1 = 'Enter your house number and street.'; if (!co.address.city.trim()) E.city = 'Enter your city.'; if (!isPin(pin)) E.pin = pinMsg; else if (buyZoneBad) E.pin = 'We do not deliver to this PIN code yet. Try another address or ask the concierge.'; else if (rentZoneBad) E.pin = `We do not deliver rentals${zone ? ` to ${zone.city}` : ' to this PIN code'} yet. Switch the rental to atelier pickup below.` }
  if (!co.accepted) E.accepted = 'Please read and accept the terms to continue.'
  const err = (k: string) => (tried ? E[k] : undefined)
  const c = (k: 'name' | 'phone' | 'email') => ({ value: co.contact[k], error: err(k), onChange: (e: { target: { value: string } }) => { const v = e.target.value; mutate((x) => { x.checkout.contact[k] = v }) } })
  const a = (k: 'line1' | 'area' | 'city') => ({ value: co.address[k], error: err(k), onChange: (e: { target: { value: string } }) => { const v = e.target.value; mutate((x) => { x.checkout.address[k] = v }) } })
  const issues = checkLines(d, lines, Date.now())
  const next = () => {
    setTried(true)
    if (Object.keys(E).length) { setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 30); return }
    const bad = mutate((x) => { x.checkout.address.pin = pin; x.checkout.status = 'idle'; x.checkout.attempts = 0; return holdLines(x, checkoutLines(x), Date.now()) })
    if (bad.length) return say(bad[0].message, 'bad')
    r.go('/pay')
  }
  return (
    <Page title={t('Checkout')} back={{ to: '/bag', label: 'Back to bag' }}>
      {rent.length > 0 && !buy.length && <Steps steps={['Size and fit', 'Dates and delivery', 'Your details', 'Payment']} at={2} />}
      <div className="grid gap-10 desk:grid-cols-[1.45fr_1fr] desk:gap-14" ref={form}>
        <div className="space-y-11">
          <section aria-labelledby="c1" data-spot="contact"><div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="c1" className="!text-[1.8rem]">Your details</h2><button type="button" className="lnk min-h-11 text-[0.95rem]" onClick={() => mutate((x) => { x.checkout.contact = { ...PRIYA }; x.checkout.address = { ...PRIYA_HOME } })}>Fill with a sample customer</button></div><p className="mt-1 text-mute">You are checking out as a guest. You can create an account afterwards if you wish.</p>
            <div className="mt-5 grid gap-5 tab:grid-cols-2"><Field label="Full name" autoComplete="name" className="tab:col-span-2" {...c('name')} /><Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98400 12345" hint="For delivery updates. Nothing is sent in this demo." {...c('phone')} /><Field label="Email" type="email" autoComplete="email" optional hint="For your receipt." {...c('email')} /></div></section>
          {needAddress && <section aria-labelledby="c2" data-spot="address"><h2 id="c2" className="!text-[1.8rem]">Delivery address</h2>
            <div className="mt-5 grid gap-5 tab:grid-cols-2"><Field label="House number and street" autoComplete="address-line1" className="tab:col-span-2" {...a('line1')} /><Field label="Area or landmark" optional autoComplete="address-line2" {...a('area')} /><Field label="City" autoComplete="address-level2" {...a('city')} /><Field label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" value={pin} error={err('pin') ?? (rentZoneBad || buyZoneBad ? E.pin : undefined)} hint={zone ? `Serviceable: ${zone.city}` : undefined} onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); mutate((x) => { x.checkout.address.pin = v; x.prefs.pin = v }) }} /></div>
            {rentZoneBad && <Btn kind="line" sm className="mt-4" onClick={() => mutate((x) => { for (const l of checkoutLines(x)) if (l.rental) l.rental.fulfil = 'pickup' })}>Switch rental to atelier pickup</Btn>}</section>}
          {buy.length > 0 && <section aria-labelledby="c3" data-spot="buy-delivery"><h2 id="c3" className="!text-[1.8rem]">Delivery for your purchase</h2><Chips className="mt-4" hideLabel label="Delivery method" value={co.buyFulfil} onChange={(v) => mutate((x) => { x.checkout.buyFulfil = v as 'standard' | 'express' })} options={(['standard', 'express'] as const).map((k) => ({ value: k, label: <span className="num text-left">{k === 'standard' ? 'Standard' : 'Express'}, {shortDate(purchaseEta(d, pin, buy.map((l) => l.fit), k === 'express'))}, {k === 'standard' ? (d.config.buyDelivery ? inr(d.config.buyDelivery) : 'free') : inr(d.config.expressDelivery)}</span> }))} /></section>}
          <section aria-labelledby="c4" data-spot="terms"><h2 id="c4" className="!text-[1.8rem]">Before you pay</h2>
            <div className="mt-4 divide-y divide-hair border-y border-hair text-[0.95rem]">
              {(rent.length > 0 ? [['Cancellation', `Cancel or move your date up to ${d.config.cancelDays} days before delivery for a full refund. After that the rental charge is not refundable, but the deposit is.`], ['Damage', 'Normal wear is covered. Burns, tears, permanent stains or missing pieces may lead to a repair charge, which we document and show you first.'], ['Late return', `${inr(d.config.lateFeePerDay)} for each day after the return date, taken from the deposit.`], ['Deposit refund', 'Released after the garment is inspected, usually within 5 days of its return. It is not guaranteed in full if there is damage or a late return.']] : []).concat(buy.length ? [['Purchase returns', `Ask within ${d.config.returnDays} days of delivery. ${d.config.alteredReturnable ? '' : 'Altered pieces cannot be returned.'}`]] : []).map(([k, v]) => <div key={k} className="grid gap-1 py-3.5 tab:grid-cols-[150px_1fr]"><p className="font-semibold">{k}</p><p className="text-mute">{v}</p></div>)}
            </div>
            <div className="mt-3"><Tick checked={co.accepted} error={err('accepted')} onChange={(v) => mutate((x) => { x.checkout.accepted = v })}>I have read and accept the {rent.length > 0 && buy.length > 0 ? 'rental and purchase' : rent.length ? 'rental' : 'purchase'} terms above.</Tick></div></section>
        </div>
        <Summary lines={lines} express={express} title="Your order">
          <ul className="mt-5 space-y-3 border-t border-paper-line pt-4">{lines.map((l) => { const p = product(d, l.productId), w = l.rental && rentalWindow(l.rental.eventDate, l.rental.duration), bad = issues.find((i) => i.lineId === l.id); return <li key={l.id} className="grid grid-cols-[54px_1fr] gap-3 text-[0.95rem]"><Img src={p.images[0].src} alt="" pos={p.images[0].pos} className="aspect-[3/4] w-full" /><div><p className="font-semibold leading-snug">{p.name}</p><p className="num text-sm text-paper-mute">{l.mode === 'rent' ? 'Rent' : 'Buy'}, {l.size === 'Free' ? 'one size' : `size ${l.size}`}{l.qty > 1 && `, quantity ${l.qty}`}{l.fit.type !== 'standard' && `, ${label(d, l.fit).toLowerCase()}`}</p>{w && <p className="num text-sm text-paper-mute">{l.rental!.duration} days: {l.rental!.fulfil === 'pickup' ? 'collect' : 'delivery'} {shortDate(w.from)}, return {shortDate(w.to)}</p>}{bad && <p className="text-sm font-semibold text-bad-d">{bad.message}</p>}</div></li> })}</ul>
          <Btn full kind="wine" className="mt-5" onClick={next}>{t('Continue to payment')}</Btn>
          <p className="mt-3 text-center text-sm text-paper-mute">We check stock again now, then hold your pieces for {d.config.holdMinutes} minutes.</p>
          {tried && Object.keys(E).length > 0 && <p role="alert" className="mt-3 text-center text-sm font-semibold text-bad-d">{plural(Object.keys(E).length, 'detail')} to complete.</p>}
        </Summary>
      </div>
    </Page>
  )
}

/* ------------------------------------------------ simulated payment -------------------------------------------- */
const METHODS: [PayMethod, string, string][] = [['upi', 'UPI', 'Approve the request in your UPI app'], ['credit', 'Credit card', 'Visa, Mastercard, RuPay'], ['debit', 'Debit card', 'All Indian banks'], ['netbanking', 'Net banking', 'Continue with your bank']]
export function PayPage() {
  const d = useD(), r = useRouter(), { mutate } = useAct(), co = d.checkout, lines = checkoutLines(d), now = useNow(!!co.hold), [busy, setBusy] = useState(false), [outcome, setOutcome] = useState<PayOutcome>('success'), lock = useRef(false)
  const left = co.hold ? Math.max(0, co.hold.expiresAt - now) : 0
  useEffect(() => { if (co.hold && left === 0 && !busy) mutate((x) => { pay(x, 'success', Date.now()) }) }, [left === 0, !!co.hold]) // eslint-disable-line
  if (!lines.length) return <Page title="Payment"><Empty title="Nothing to pay" action={<Btn to="/orders">See my orders</Btn>}>Your bag is empty.</Empty></Page>
  const total = totalsFor(d, lines, co.buyFulfil === 'express').total
  const run = (o: PayOutcome) => {
    if (lock.current) return
    lock.current = true; setBusy(true)
    setTimeout(() => {
      const res = mutate((x) => pay(x, o, Date.now()))
      lock.current = false; setBusy(false)
      if (res.ok) r.go(`/confirmed/${res.order.ref}`, { replace: true })
    }, 1300)
  }
  const recheck = () => { const bad = mutate((x) => { x.checkout.status = 'idle'; return holdLines(x, checkoutLines(x), Date.now()) }); if (bad.length) r.go('/bag') }
  const mm = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`
  const held = !!co.hold && left > 0
  return (
    <Page title="Payment" back={{ to: '/checkout', label: 'Return to checkout' }}>
      <div className="grid gap-10 desk:grid-cols-[1.35fr_1fr] desk:gap-14">
        <div>
          {held ? <p className="card flex items-center justify-between gap-4 px-4 py-3" data-spot="hold"><span>Your pieces are held for you</span><span className="num text-[1.2rem] font-bold text-gold-2" role="timer" data-testid="hold">{mm}</span></p>
            : <Note tone="bad"><p data-testid="expired">The hold on your pieces has ended. Nothing was charged.</p><Btn sm kind="line" className="mt-3" onClick={recheck}>Check availability again</Btn></Note>}
          <div aria-live="assertive">
            {co.status === 'failed' && held && <Note tone="bad" className="mt-4"><p data-testid="failed">The payment did not go through. Nothing was charged, and your pieces are still on hold. Try again or choose another method.</p></Note>}
            {co.status === 'pending' && held && <Note className="mt-4"><p data-testid="pending">Your bank has not confirmed the payment yet. We are keeping your pieces on hold.</p><Btn sm className="mt-3" disabled={busy} onClick={() => run('success')}>Check payment status</Btn></Note>}
          </div>
          <fieldset className="mt-7" disabled={busy} data-spot="methods"><legend className="mb-3 text-[1.05rem] font-semibold">Choose a payment method</legend>
            <div role="radiogroup" aria-label="Payment method" className="border border-hair">{METHODS.map(([k, l, s]) => <label key={k} className={cx('flex min-h-[66px] items-center gap-4 border-b border-hair px-4 last:border-b-0', co.method === k && 'bg-gold/10')}><input type="radio" name="method" className="tick !mt-0" checked={co.method === k} onChange={() => mutate((x) => { x.checkout.method = k })} /><span><span className="block font-semibold">{l}</span><span className="text-sm text-mute">{s}</span></span></label>)}</div>
            <p className="mt-3 flex items-start gap-2 text-[0.95rem] text-mute"><Lock size={16} className="mt-1 flex-none" aria-hidden />This is a simulation. We never ask for a card number, UPI ID, PIN or bank login.</p></fieldset>
          <div className="mt-7 border border-dashed border-gold/70 p-4" data-spot="sim"><p className="font-semibold text-gold-2">Presenter: choose what the bank says</p>
            <Chips className="mt-3" hideLabel label="Simulated outcome" value={outcome} onChange={(v) => setOutcome(v as PayOutcome)} options={[{ value: 'success', label: 'Successful' }, { value: 'failed', label: 'Failed' }, { value: 'pending', label: 'Pending' }]} />
            <button type="button" className="lnk mt-3 min-h-11 text-[0.95rem]" disabled={!held || busy} onClick={() => mutate((x) => { if (x.checkout.hold) { releaseHold(x); x.checkout.status = 'expired' } })}>End the hold now</button></div>
        </div>
        <Summary lines={lines} express={co.buyFulfil === 'express'} title="Amount to pay">
          <Btn full kind="wine" className="mt-5" disabled={!held || busy} onClick={() => run(outcome)}>{busy ? 'Confirming with your bank…' : co.status === 'failed' ? `Retry payment of ${inr(total)}` : `Pay ${inr(total)}`}</Btn>
          <Btn full kind="line" className="mt-3" disabled={busy} onClick={() => { mutate((x) => { releaseHold(x) }); r.go('/checkout') }}>Return to checkout</Btn>
        </Summary>
      </div>
    </Page>
  )
}

/* ------------------------------------------------ confirmation ------------------------------------------------- */
export function ConfirmedPage({ refId }: { refId: string }) {
  const d = useD(), t = useT(), o = findOrder(d, refId), chat = useConcierge(), { mutate, say } = useAct()
  if (!o) return <Page title="Order not found"><Empty title="We cannot find that reference" action={<Btn to="/orders">See my orders</Btn>}>Check the reference and try again.</Empty></Page>
  const T = o.totals, notes = d.notes.filter((n) => n.ref === o.ref).slice(0, 2)
  return (
    <div className="wrap pb-20 pt-10">
      <div className="paper mx-auto max-w-4xl p-6 tab:p-12" data-spot="confirmed">
        <p className="text-paper-mute">{o.kind === 'rental' ? 'Booking confirmed' : o.kind === 'purchase' ? 'Order confirmed' : 'Booking and order confirmed'}</p>
        <h1 className="mt-1 !text-[clamp(2.2rem,5cqw,3.7rem)]">{o.kind === 'purchase' ? 'It’s yours' : 'It’s reserved for you'}, {o.contact.name.split(' ')[0]}.</h1>
        <p className="num mt-4 inline-block bg-wine px-4 py-2 text-[1.15rem] font-bold text-ivory" data-testid="ref">{o.ref}</p>
        <div className="mt-9 space-y-8">
          {o.rentals.map((x) => <section key={x.ref} className="grid grid-cols-[92px_1fr] gap-5 tab:grid-cols-[130px_1fr]"><Img src={x.line.image} alt={x.line.name} className="aspect-[3/4] w-full" /><div><h2 className="!text-[1.7rem]">{x.line.name}</h2><p className="text-paper-mute">Rental, size {x.line.size}, {x.plan.duration} days. {x.ref !== o.ref && x.ref}</p>{x.customFit === 'pending' && <Note className="mt-3">Your booking is confirmed in size {x.line.size}. The custom fit is a request: our tailors will confirm it within one working day.</Note>}</div><div className="col-span-2 max-w-lg tab:-mt-16 tab:ml-[150px]"><RentalTimeline paper eventDate={x.plan.eventDate} duration={x.plan.duration} pickup={x.plan.fulfil === 'pickup'} /></div></section>)}
          {o.purchase && <section><ul className="space-y-4">{o.purchase.lines.map((l, i) => <li key={i} className="grid grid-cols-[92px_1fr] gap-5 tab:grid-cols-[130px_1fr]"><Img src={l.image} alt={l.name} className="aspect-[3/4] w-full" /><div><h2 className="!text-[1.7rem]">{l.name}</h2><p className="text-paper-mute">Purchase, {l.size === 'Free' ? 'one size' : `size ${l.size}`}, quantity {l.qty}{l.fit.type !== 'standard' && `, ${label(d, l.fit).toLowerCase()}`}</p></div></li>)}</ul><p className="mt-4 font-semibold">Estimated delivery {longDate(o.purchase.eta)}</p></section>}
        </div>
        <div className="mt-9 grid gap-8 tab:grid-cols-2">
          <div><h2 className="!text-[1.5rem]">Payment</h2><Rows className="mt-2" rows={[T.rentSubtotal > 0 && [t('Rental charge'), inr(T.rentSubtotal)], T.buySubtotal > 0 && ['Purchase', inr(T.buySubtotal)], T.alterations > 0 && ['Fitting', inr(T.alterations)], ['Delivery', T.delivery ? inr(T.delivery) : 'Free'], T.discount > 0 && ['Discount', inr(-T.discount)], T.taxAdded > 0 && ['Taxes', inr(T.taxAdded)], T.deposits > 0 && [t('Refundable deposit'), inr(T.deposits)], [<strong>Paid (simulated)</strong>, <strong data-testid="paid">{inr(T.total)}</strong>]]} /></div>
          <div><h2 className="!text-[1.5rem]">Message preview</h2><p className="mt-1 text-sm text-paper-mute">This is what a customer would receive. Nothing was sent.</p>{notes.map((n) => <div key={n.id} className="mt-3 border border-paper-line bg-[#fffdf9] p-3 text-[0.925rem]"><p className="text-sm font-semibold">{n.channel} to {n.to || 'the customer'}</p><p className="mt-1">{n.body}</p></div>)}</div>
        </div>
        <div className="mt-9 flex flex-wrap gap-3">{o.rentals.map((x) => <Btn key={x.ref} kind="wine" to={`/rental/${x.ref}`}>{o.rentals.length > 1 ? `Track ${x.ref.split('-').at(-1)}` : t('Track my rental')}</Btn>)}{o.purchase && <Btn kind={o.rentals.length ? 'line' : 'wine'} to={`/order/${o.purchase.ref}`}>Track my order</Btn>}<Btn kind="line" onClick={() => chat.open(o.ref)}>{t('Contact concierge')}</Btn></div>
      </div>
      {!d.account.created && <div className="card mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-between gap-4 p-5 tab:px-12"><div><h2 className="!text-[1.6rem]">Keep this in one place?</h2><p className="text-mute">Create an optional account to save your sizes and see every booking. No password is needed in this demo.</p></div><Btn kind="line" onClick={() => { mutate((x) => { x.account = { ...x.account, created: true, ...o.contact } }); say('Your demo account is ready.', 'ok', { to: '/account', cta: 'Open' }) }}>Create my account</Btn></div>}
    </div>
  )
}
