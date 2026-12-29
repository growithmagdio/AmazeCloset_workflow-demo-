import { useState } from 'react'
import { useAct, useD } from '@/lib/store'
import { A, useRouter } from '@/lib/router'
import { useT } from '@/lib/i18n'
import type { Order, Purchase, Rental, RentalStage, Size } from '@/lib/types'
import {
  PURCHASE_LABEL, RENTAL_LABEL, allRentals, atelier, buySizes, deductionTotal, findOrder, findPurchase, findRental, fitLabel, isPast, product, purchaseDate, purchaseFlow, refundable, rentalDate, rentalFlow,
  requestFlow, requestLabel, requestReturn, respondDeduction, returnEligibility, scheduleReturn,
} from '@/lib/engine'
import { inr, longDate, plural, shortDate } from '@/lib/format'
import { Btn, Chips, Empty, Img, Note, Page, Rows, Select, Sheet, Tag, Track, cx, type Step } from '@/ui/kit'
import { RentalTimeline } from '@/components/shop'
import { InvoiceSheet } from '@/components/Invoice'
import { useConcierge } from '@/components/Concierge'
import { ReviewSheet } from './Product'

const mine = (o: Order) => o.owner === 'session'
const REFUND: RentalStage[] = ['return_received', 'inspection', 'deduction_review', 'refund_approved', 'refund_processing', 'refunded']
const steps = <T extends string>(flow: T[], at: T, label: (s: T) => string, date: (s: T) => string | undefined, note?: (s: T) => React.ReactNode): Step[] => flow.map((s, i) => { const n = flow.indexOf(at), last = i === flow.length - 1; return { label: label(s), date: date(s), state: i < n || (i === n && last) ? 'done' : i === n ? 'now' : 'next', note: note?.(s) } })
export const rentalWord = (r: Rental) => (r.stage === 'refunded' ? 'Complete' : isPast(r, 'return_received') ? 'Deposit in progress' : isPast(r, 'delivered') ? 'With you' : 'Upcoming')
const stageLabel = (r: Rental, s: RentalStage) => (s === 'delivered' && r.plan.fulfil === 'pickup' ? 'Collected from atelier' : s === 'ready' && r.plan.fulfil === 'pickup' ? 'Ready to collect' : s === 'return_collected' && r.returnMode === 'dropoff' ? 'Dropped off at atelier' : RENTAL_LABEL[s])

/* ------------------------------------------------ rental tracking --------------------------------------------- */
function NextAction({ r }: { r: Rental }) {
  const d = useD(), { say } = useAct(), [sched, setSched] = useState(false)
  const pickup = r.plan.fulfil === 'pickup', place = atelier(d, r.plan.atelierId)
  const A1 = (title: string, text: React.ReactNode, act?: React.ReactNode) => <div className="border border-gold bg-gold/10 p-5" data-spot="next"><h2 className="!text-[1.6rem]">{title}</h2><div className="mt-2 text-ivory/90">{text}</div>{act && <div className="mt-4 flex flex-wrap gap-3">{act}</div>}</div>
  const body = () => {
    if (r.customFit === 'pending') return A1('Waiting for the tailor', `Your booking is safe in size ${r.line.size}. We will confirm or suggest an alternative to your custom fit within one working day.`, <Btn sm kind="line" to={`/book-fitting?for=${r.line.productId}&back=/rental/${r.ref}`}>Book a fitting meanwhile</Btn>)
    if (!isPast(r, 'delivered')) return A1(r.stage === 'ready' ? (pickup ? 'Ready to collect' : 'Packed and on schedule') : 'Nothing to do for now', pickup ? `Collect it on ${longDate(r.deliveryDate)} from ${place.name}, ${place.area}. Open ${place.hours}.` : `It arrives on ${longDate(r.deliveryDate)}. Please keep your phone nearby.`, <Btn sm kind="line" to={`/book-fitting?for=${r.line.productId}&back=/rental/${r.ref}`}>Book a fitting</Btn>)
    if (r.stage === 'delivered') return A1('Enjoy your day', `Please have it ready to return on ${longDate(r.returnDate)}. Choose how, and when.`, <Btn sm onClick={() => setSched(true)}>Schedule my return</Btn>)
    if (r.stage === 'return_scheduled') return A1('Return booked', <>{r.returnMode === 'dropoff' ? `Drop it at ${place.name}` : 'We will collect it from your door'} on {longDate(r.returnDate)}, {r.returnSlot}. Put every piece back in the garment box: {r.line.name && product(d, r.line.productId).includes.join(', ').toLowerCase()}.</>, <Btn sm kind="line" to={`/rental/${r.ref}/return`}>Return instructions</Btn>)
    if (r.stage === 'deduction_review' && !r.deductionAccepted) return A1('Please review a deduction', `We propose keeping ${inr(deductionTotal(r))} from your deposit. See the reason and evidence before you agree.`, <Btn sm to={`/rental/${r.ref}/return`}>Review now</Btn>)
    if (r.stage === 'refunded') return A1('All done', `${inr(r.refunded)} was refunded (simulated). Thank you for returning it with care.`, <Btn sm to="/shop?mode=rent">Rent Another Look</Btn>)
    return A1('Your deposit is on its way through', isPast(r, 'refund_approved') ? `We approved a refund of ${inr(refundable(r))}.` : 'We inspect the garment before releasing the deposit.', <Btn sm kind="line" to={`/rental/${r.ref}/return`}>Follow the refund</Btn>)
  }
  return <>{body()}{sched && <ReturnSheet r={r} onClose={() => setSched(false)} onDone={() => { setSched(false); say('Your return is scheduled.') }} />}</>
}
function ReturnSheet({ r, onClose, onDone }: { r: Rental; onClose: () => void; onDone: () => void }) {
  const d = useD(), { mutate } = useAct(), [how, setHow] = useState<'collection' | 'dropoff'>(r.plan.fulfil === 'pickup' ? 'dropoff' : 'collection'), [slot, setSlot] = useState('4 pm to 7 pm')
  return <Sheet title="Schedule your return" onClose={onClose} foot={<Btn full onClick={() => { mutate((x) => scheduleReturn(x, r.ref, how, slot)); onDone() }}>Confirm return for {shortDate(r.returnDate)}</Btn>}><Chips label="How would you like to return it?" value={how} onChange={(v) => setHow(v as typeof how)} options={[{ value: 'collection', label: 'Collect from my door' }, { value: 'dropoff', label: `Drop at ${atelier(d, r.plan.atelierId).name}` }]} /><Chips className="mt-6" label={`Time on ${longDate(r.returnDate)}`} value={slot} onChange={setSlot} options={['10 am to 1 pm', '1 pm to 4 pm', '4 pm to 7 pm'].map((v) => ({ value: v, label: v }))} /></Sheet>
}
export function RentalPage({ refId }: { refId: string }) {
  const d = useD(), r = findRental(d, refId), chat = useConcierge(), [inv, setInv] = useState(false), t = useT()
  if (!r) return <Missing what="rental" />
  const o = findOrder(d, r.orderRef)!, track = rentalFlow(r).filter((s) => !REFUND.includes(s) || s === 'return_received').slice(0, -1), at = track.includes(r.stage) ? r.stage : track.at(-1)!
  const list = steps(track, at, (s) => stageLabel(r, s), (s) => r.log.find((l) => l.stage === s)?.at ?? rentalDate(d, r, s))
  if (isPast(r, 'return_received')) list.forEach((x) => (x.state = 'done'))
  return (
    <Page title={r.line.name} back={{ to: '/rentals', label: t('My rentals') }} intro={<><span className="num" data-testid="rental-ref">{r.ref}</span>, size {r.line.size}, {fitLabel(d, r.line.fit).toLowerCase()}</>} aside={<Tag tone="gold">{rentalWord(r)}</Tag>}>
      <div className="grid gap-10 desk:grid-cols-[1.35fr_1fr] desk:gap-16">
        <div className="space-y-9"><NextAction r={r} />
          {r.lateDays > 0 && <Note tone="bad">Returned {plural(r.lateDays, 'day')} late. The late fee is {inr(r.lateDays * d.config.lateFeePerDay)}.</Note>}
          <section aria-label="Rental status" data-spot="track"><Track steps={list} /></section></div>
        <aside className="space-y-6">
          <div className="paper p-5 tab:p-7"><div className="mb-6 flex gap-4"><Img src={r.line.image} alt={r.line.name} className="aspect-[3/4] w-[96px]" /><div><h2 className="!text-[1.5rem]">Your dates</h2><p className="mt-1 text-[0.95rem] text-paper-mute">{r.plan.fulfil === 'pickup' ? `Pickup from ${atelier(d, r.plan.atelierId).name}` : `Delivery to ${o.address.area || o.address.city}`}</p></div></div><RentalTimeline paper eventDate={r.plan.eventDate} duration={r.plan.duration} pickup={r.plan.fulfil === 'pickup'} />
            <Rows className="mt-5" rows={[['Rental charge', inr(r.line.unitPrice)], r.line.alterCharge > 0 && ['Fitting', inr(r.line.alterCharge)], ['Refundable deposit', inr(r.deposit)], ['Deposit status', r.stage === 'refunded' ? `${inr(r.refunded)} refunded` : isPast(r, 'refund_approved') ? 'Refund approved' : 'Held safely']]} /></div>
          <Btn full kind="line" to={`/rental/${r.ref}/return`}>Return and deposit refund</Btn><Btn full kind="line" onClick={() => setInv(true)}>View invoice</Btn><Btn full kind="line" onClick={() => chat.open(r.ref)}>{t('Contact concierge')}</Btn>
          <p className="text-sm text-mute">Need to change plans? You can cancel or move your date for free until {d.config.cancelDays} days before delivery.</p>
        </aside>
      </div>
      {inv && <InvoiceSheet o={o} onClose={() => setInv(false)} />}
    </Page>
  )
}
export function RentalReturnPage({ refId }: { refId: string }) {
  const d = useD(), r = findRental(d, refId), { mutate, say } = useAct(), [review, setReview] = useState(false), [asked, setAsked] = useState(false)
  if (!r) return <Missing what="rental" />
  const flow: RentalStage[] = ['return_scheduled', 'return_collected', 'return_received', 'inspection', ...(r.deductions.length ? (['deduction_review'] as const) : []), 'refund_approved', 'refund_processing', 'refunded']
  const started = isPast(r, 'return_scheduled')
  const list: Step[] = started ? steps(flow, r.stage, (s) => stageLabel(r, s), (s) => r.log.find((l) => l.stage === s)?.at ?? rentalDate(d, r, s), (s) => s === 'inspection' && isPast(r, 'inspection') ? r.inspectionNote || (r.deductions.length ? 'We found something to review with you.' : 'Checked for stains, tears and missing pieces.') : null) : flow.map((s) => ({ label: stageLabel(r, s), date: rentalDate(d, r, s), state: 'next' }))
  const done = r.stage === 'refunded'
  return (
    <Page title="Return and deposit" back={{ to: `/rental/${r.ref}`, label: r.line.name }} intro={<span className="num">{r.ref}</span>}>
      <div className="grid gap-10 desk:grid-cols-[1.35fr_1fr] desk:gap-16">
        <div className="space-y-9">
          {!isPast(r, 'return_collected') && <section className="card p-5 tab:p-7" data-spot="instructions"><h2 className="!text-[1.7rem]">How to return it</h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-ivory/90"><li>Leave it as worn. Please do not wash or iron it.</li><li>Put everything in the garment box: {product(d, r.line.productId).includes.join(', ').toLowerCase()}.</li><li>{r.returnMode === 'dropoff' || (!r.returnMode && r.plan.fulfil === 'pickup') ? `Bring it to ${atelier(d, r.plan.atelierId).name}` : 'Hand it to our courier'} on {longDate(r.returnDate)}{r.returnSlot && `, ${r.returnSlot}`}.</li><li>Tell us about any stain or damage. It helps us treat the fabric in time.</li></ol>{r.stage === 'delivered' && <Btn sm className="mt-5" to={`/rental/${r.ref}`}>Schedule my return</Btn>}</section>}
          {r.stage === 'deduction_review' && !r.deductionAccepted && <section className="paper p-5 tab:p-7" data-spot="deduction"><h2 className="!text-[1.8rem]">A proposed deduction</h2><p className="mt-2 text-paper-mute">Please check this before we take anything from your deposit.</p><ul className="mt-4">{r.deductions.map((x, i) => <li key={i} className="flex justify-between gap-6 border-t border-paper-line py-3"><span><strong>{x.label}</strong><span className="block text-sm text-paper-mute">{x.evidence}</span></span><span className="num font-bold">{inr(x.amount)}</span></li>)}</ul><p className="num flex justify-between border-t-2 border-[#1d1814] pt-3 text-[1.1rem] font-bold"><span>You would receive</span><span>{inr(refundable(r))}</span></p><div className="mt-5 flex flex-wrap gap-3"><Btn kind="wine" onClick={() => { mutate((x) => respondDeduction(x, r.ref, true)); say('Thank you. Your refund is approved.') }}>Accept and refund me</Btn><Btn kind="line" disabled={asked} onClick={() => { mutate((x) => respondDeduction(x, r.ref, false)); setAsked(true); say('A concierge will review this with you.', 'ok', { to: '/support', cta: 'View' }) }}>{asked ? 'Review requested' : 'Ask for a review'}</Btn></div></section>}
          {done && <section className="border border-gold bg-gold/10 p-5 tab:p-7" data-spot="refunded"><h2 className="!text-[2rem]"><span className="num" data-testid="refunded">{inr(r.refunded)}</span> refunded</h2><p className="mt-2 text-mute">Simulated refund to your original payment method{r.deductions.length > 0 && `, after ${inr(deductionTotal(r))} in agreed deductions`}.</p><div className="mt-5 flex flex-wrap gap-3"><Btn to="/shop?mode=rent">Rent Another Look</Btn><Btn kind="line" onClick={() => setReview(true)}>Write a review</Btn></div></section>}
          <section aria-label="Refund status" data-spot="refund-track"><Track steps={list} /></section>
        </div>
        <aside className="paper h-fit p-5 tab:p-7"><h2 className="!text-[1.6rem]">Your deposit</h2><Rows className="mt-2" rows={[['Held', inr(r.deposit)], ...r.deductions.map((x): [React.ReactNode, React.ReactNode] => [x.label, inr(-x.amount)]), [<strong>{done ? 'Refunded' : 'Refund if approved'}</strong>, <strong>{inr(refundable(r))}</strong>]]} /><p className="mt-4 text-sm text-paper-mute">A full refund depends on the inspection and on returning the garment on time. We document any deduction and show it to you first.</p></aside>
      </div>
      {review && <ReviewSheet productId={r.line.productId} name={r.line.name} mode="rent" onClose={() => setReview(false)} />}
    </Page>
  )
}
const Missing = ({ what }: { what: string }) => <Page title={`We cannot find that ${what}`}><Empty title="Check the reference" action={<><Btn to="/orders">See my orders</Btn><Btn kind="line" to="/support">Get help</Btn></>}>It may belong to a demo that has since been reset.</Empty></Page>

/* ------------------------------------------------ purchase tracking ------------------------------------------- */
export function OrderPage({ refId }: { refId: string }) {
  const d = useD(), p = findPurchase(d, refId), chat = useConcierge(), t = useT(), [inv, setInv] = useState(false), [ask, setAsk] = useState<number | null>(null), [review, setReview] = useState<number | null>(null)
  if (!p) return <Missing what="order" />
  const o = findOrder(d, p.orderRef)!, done = p.stage === 'delivered'
  return (
    <Page title={done ? 'Delivered' : `Arriving ${shortDate(p.eta)}`} back={{ to: '/orders', label: t('My orders') }} intro={<><span className="num" data-testid="order-ref">{p.ref}</span>, ordered {longDate(o.createdAt)}</>} aside={<Tag tone="wine">Purchase, yours to keep</Tag>}>
      <div className="grid gap-10 desk:grid-cols-[1fr_1.25fr] desk:gap-16">
        <section aria-label="Order status" data-spot="track"><Track steps={steps(purchaseFlow(p), p.stage, (s) => PURCHASE_LABEL[s], (s) => p.log.find((l) => l.stage === s)?.at ?? purchaseDate(p, s))} />
          <div className="mt-8 flex flex-wrap gap-3"><Btn kind="line" sm onClick={() => setInv(true)}>View invoice</Btn><Btn kind="line" sm onClick={() => chat.open(p.ref)}>{t('Contact concierge')}</Btn></div></section>
        <div><h2 className="!text-[1.8rem]">In this order</h2>
          <ul className="mt-3">{p.lines.map((l, i) => { const e = returnEligibility(d, p, i), req = p.requests.find((x) => x.productId === l.productId && x.size === l.size); return (
            <li key={i} className="border-t border-hair py-5"><div className="grid grid-cols-[92px_1fr] gap-5"><Img src={l.image} alt={l.name} className="aspect-[3/4] w-full" /><div><h3>{l.name}</h3><p className="num mt-1 text-mute">{l.size === 'Free' ? 'One size' : `Size ${l.size}`}, quantity {l.qty}, {inr(l.unitPrice * l.qty)}</p>{l.fit.type !== 'standard' && <p className="text-sm text-mute">{fitLabel(d, l.fit)}, {inr(l.alterCharge)}</p>}
              {!req && <p className={cx('mt-2 text-sm', e.ok ? 'text-ok' : 'text-mute')}>{e.reason}</p>}
              {done && <div className="mt-3 flex flex-wrap gap-2">{e.ok && <Btn sm kind="line" onClick={() => setAsk(i)}>Return{d.config.exchangeAllowed && ' or exchange'}</Btn>}<Btn sm kind="line" onClick={() => setReview(i)}>Write a review</Btn></div>}</div></div>
              {req && <div className="card mt-4 p-5" data-spot="request"><p className="font-semibold">{req.type === 'return' ? 'Return' : `Exchange for size ${req.newSize}`} <span className="num font-normal text-mute">{req.id}</span></p><p className="mb-4 text-sm text-mute">{req.reason}{req.type === 'return' && `. Refund ${inr(req.amount)}`}</p><Track steps={steps(requestFlow, req.stage, (s) => requestLabel(req, s), (s) => req.log.find((x) => x.stage === s)?.at)} /></div>}
            </li>) })}</ul>
          {done && <p className="mt-2"><A to="/shop?who=Jewellery&mode=buy" className="lnk">Shop pieces to wear with it</A></p>}
        </div>
      </div>
      {inv && <InvoiceSheet o={o} onClose={() => setInv(false)} />}
      {ask !== null && <ReturnRequestSheet p={p} i={ask} onClose={() => setAsk(null)} />}
      {review !== null && <ReviewSheet productId={p.lines[review].productId} name={p.lines[review].name} mode="buy" onClose={() => setReview(null)} />}
    </Page>
  )
}
function ReturnRequestSheet({ p, i, onClose }: { p: Purchase; i: number; onClose: () => void }) {
  const d = useD(), { mutate, say } = useAct(), l = p.lines[i], sizes = buySizes(d, product(d, l.productId)).filter((s) => s !== l.size)
  const [type, setType] = useState<'return' | 'exchange'>('return'), [reason, setReason] = useState('The size is not right'), [size, setSize] = useState<Size | ''>(''), [bad, setBad] = useState('')
  return (
    <Sheet title="Return or exchange" onClose={onClose} foot={<Btn full onClick={() => { const e = mutate((x) => requestReturn(x, p.ref, i, type, reason, size || undefined)); if (e) return setBad(e); say('Request received. Follow it on this page.'); onClose() }}>Send request</Btn>}>
      <p className="mb-5 text-mute">{l.name}, size {l.size}</p>
      <Chips label="What would you like?" value={type} onChange={(v) => { setType(v as typeof type); setBad('') }} options={[{ value: 'return', label: `Refund ${inr(l.unitPrice * l.qty)}` }, { value: 'exchange', label: 'Exchange size', off: !d.config.exchangeAllowed || !sizes.length }]} />
      {type === 'exchange' && <Chips className="mt-5" label="New size, in stock now" value={size} onChange={(v) => setSize(v as Size)} options={sizes.map((s) => ({ value: s, label: s }))} />}
      <Select className="mt-5" label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>{['The size is not right', 'It looks different from the photos', 'It arrived with a fault', 'I changed my mind'].map((x) => <option key={x}>{x}</option>)}</Select>
      <p className="mt-4 text-sm text-mute">We collect it from your door. The refund is released after a quick check that it is unworn.</p>{bad && <Note tone="bad" className="mt-4">{bad}</Note>}
    </Sheet>
  )
}

/* ------------------------------------------------ lists -------------------------------------------------------- */
export function RentalRow({ r }: { r: Rental }) {
  return <li><A to={`/rental/${r.ref}`} className="grid grid-cols-[72px_1fr] items-center gap-4 border-b border-hair py-4 hover:bg-cocoa tab:grid-cols-[72px_1fr_auto]"><Img src={r.line.image} alt="" className="aspect-[3/4] w-full" /><span><span className="serif block text-[1.35rem] leading-tight">{r.line.name}</span><span className="num block text-[0.95rem] text-mute">{r.ref}, size {r.line.size}</span><span className="num block text-[0.95rem] text-mute">Event {longDate(r.plan.eventDate)}</span></span><span className="col-start-2 tab:col-start-3 tab:text-right"><Tag tone="gold">{rentalWord(r)}</Tag><span className="mt-1 block text-sm text-mute">{r.customFit === 'pending' ? 'Custom fit awaiting confirmation' : stageLabel(r, r.stage)}</span></span></A></li>
}
export function PurchaseRow({ p }: { p: Purchase }) {
  return <li><A to={`/order/${p.ref}`} className="grid grid-cols-[72px_1fr] items-center gap-4 border-b border-hair py-4 hover:bg-cocoa tab:grid-cols-[72px_1fr_auto]"><Img src={p.lines[0].image} alt="" className="aspect-[3/4] w-full" /><span><span className="serif block text-[1.35rem] leading-tight">{p.lines[0].name}{p.lines.length > 1 && ` and ${p.lines.length - 1} more`}</span><span className="num block text-[0.95rem] text-mute">{p.ref}</span></span><span className="col-start-2 tab:col-start-3 tab:text-right"><Tag tone="wine">{p.stage === 'delivered' ? 'Delivered' : `Arriving ${shortDate(p.eta)}`}</Tag><span className="mt-1 block text-sm text-mute">{p.requests.length ? `${p.requests[0].type === 'return' ? 'Return' : 'Exchange'}: ${requestLabel(p.requests[0], p.requests[0].stage).toLowerCase()}` : PURCHASE_LABEL[p.stage]}</span></span></A></li>
}
export function OrdersPage() {
  const d = useD(), t = useT(), os = d.orders.filter(mine)
  return <Page title={t('My orders')} intro="Everything you have rented or bought in this demo." aside={<Btn kind="line" sm to="/rentals">{t('My rentals')}</Btn>}>{os.length ? <ul className="space-y-8">{os.map((o) => <li key={o.ref}><div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-gold pb-2"><p className="num font-semibold">{o.ref}</p><p className="num text-[0.95rem] text-mute">{longDate(o.createdAt)}, {inr(o.totals.total)}</p></div><ul>{o.rentals.map((r) => <RentalRow key={r.ref} r={r} />)}{o.purchase && <PurchaseRow p={o.purchase} />}</ul></li>)}</ul> : <NoOrders />}</Page>
}
const NoOrders = () => <Empty title="No orders yet" action={<><Btn to="/shop?mode=rent">Rent an Outfit</Btn><Btn kind="wine" to="/shop?mode=buy">Buy an Outfit</Btn></>}>Complete a checkout and it will appear here. Guest orders are saved in this browser.</Empty>
export function RentalsPage() {
  const d = useD(), t = useT(), rs = allRentals({ ...d, orders: d.orders.filter(mine) }), { go } = useRouter()
  const group = (title: string, list: Rental[]) => list.length > 0 && <section key={title}><h2 className="!text-[1.8rem]">{title}</h2><ul className="mt-2 border-t border-hair">{list.map((r) => <RentalRow key={r.ref} r={r} />)}</ul></section>
  const dep = rs.filter((r) => r.stage !== 'refunded').reduce((s, r) => s + r.deposit, 0)
  return <Page title={t('My rentals')} aside={rs.length > 0 && <div className="paper px-5 py-3" data-spot="deposits"><p className="text-sm text-paper-mute">Deposits held</p><p className="num text-[1.35rem] font-bold">{inr(dep)}</p></div>}>{rs.length ? <div className="space-y-12">{group('Upcoming', rs.filter((r) => !isPast(r, 'delivered')))}{group('With you', rs.filter((r) => isPast(r, 'delivered') && !isPast(r, 'return_received')))}{group('Deposit in progress', rs.filter((r) => isPast(r, 'return_received') && r.stage !== 'refunded'))}{group('Past rentals', rs.filter((r) => r.stage === 'refunded'))}</div> : <Empty title="No rentals yet" action={<Btn onClick={() => go('/shop?mode=rent')}>Rent an Outfit</Btn>}>Your bookings, return dates and deposits will be listed here.</Empty>}</Page>
}
