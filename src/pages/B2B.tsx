import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useAct, useD } from '@/lib/store'
import { A, useRouter } from '@/lib/router'
import type { BulkLine, Enquiry, Mode, Quote, Size } from '@/lib/types'
import { B2B_FLOW, B2B_LABEL, acceptQuote, b2bDue, b2bPaid, b2bRentRate, b2bShortages, b2bWindow, buildQuote, bulkQty, canBuy, canRent, findEnquiry, id as nid, openTicket, payMilestone, product, requestRevision, submitEnquiry } from '@/lib/engine'
import { diffDays, inr, longDate, plural, shortDate } from '@/lib/format'
import { blankEvent } from '@/lib/seed'
import { emailMsg, isEmail, isGst, isPhone, phoneMsg } from '@/lib/validators'
import { Area, Btn, Chips, Empty, Field, Img, Note, Page, Qty, Rows, Select, Sheet, Steps, Tag, Tick, Track, cx } from '@/ui/kit'

const CATS = ['Wedding planner', 'Event management company', 'Photographer', 'Fashion studio', 'Luxury boutique', 'Production house', 'Corporate event organiser', 'Bridal stylist']
const FLOW = ['Register', 'Event', 'Collection', 'Review']
export const DEMO_PARTNER = { company: 'Demo Wedding Studio', contact: 'Lakshmi Demo', email: 'studio@example.com', phone: '98400 20001', category: 'Wedding planner', city: 'Chennai', wantsGst: false, gst: '' }

export function B2BHome() {
  const d = useD(), active = d.enquiries.length > 0
  const what = [['Bulk rentals', 'Reserve several sizes of the same look across your event dates.'], ['Bulk purchases', 'Buy for a team, a boutique or a recurring production.'], ['Entourage coordination', 'One plan for the couple, the families and the guests.'], ['Editorial sourcing', 'Garments for shoots and films, with returns handled for you.'], ['Fitting management', 'Group fitting sessions, tracked piece by piece.'], ['A named account contact', 'One person for quotations, changes and returns.']]
  return (
    <>
      <section className="grid desk:min-h-[560px] desk:grid-cols-[1fr_1.1fr]" data-spot="b2b-hero">
        <div className="order-2 flex flex-col justify-center px-[clamp(1.15rem,4cqw,3rem)] py-12 desk:order-1 desk:pl-[max(3rem,calc((100cqw-1320px)/2+3rem))] desk:pr-14"><h1 className="!text-[clamp(2.5rem,5cqw,4.5rem)]">One wardrobe for the whole event</h1><p className="mt-5 max-w-[46ch] text-[1.08rem] text-mute">For planners, studios and productions who dress many people at once. Combine rentals and purchases in a single quotation.</p><div className="mt-8 flex flex-wrap gap-3"><Btn to={d.partner ? '/b2b/event' : '/b2b/register'}>{d.partner ? 'Start a new request' : 'Become a partner'}</Btn>{active && <Btn kind="line" to="/b2b/dashboard">Open my dashboard</Btn>}</div></div>
        <Img src="images/atelier-rail.webp" alt="A brass rail holding a lehenga, sherwani, anarkali and gown" eager pos="60% 50%" className="order-1 h-full max-h-[340px] w-full desk:order-2 desk:max-h-none" />
      </section>
      <div className="wrap py-16 desk:py-24">
        <div className="grid gap-12 desk:grid-cols-[1fr_1.5fr] desk:gap-20"><div><h2>What we can coordinate</h2><p className="mt-4 text-mute">These services describe the demo. Rates, priority dates and payment terms become offers only when the business approves them.</p><p className="mt-6 text-[0.95rem] text-mute">{CATS.join(', ')}.</p></div>
          <dl className="grid gap-x-10 tab:grid-cols-2">{what.map(([a, b]) => <div key={a} className="border-t border-line py-5"><dt className="serif text-[1.45rem]">{a}</dt><dd className="mt-1 text-mute">{b}</dd></div>)}</dl></div>
      </div>
    </>
  )
}
export function B2BRegister() {
  const d = useD(), r = useRouter(), { mutate } = useAct(), [f, setF] = useState(d.partner ?? { company: '', contact: '', email: '', phone: '', category: '', city: '', wantsGst: false, gst: '' }), [tried, setTried] = useState(false)
  const E: Record<string, string> = {}
  if (!f.company.trim()) E.company = 'Enter your company name.'; if (!f.contact.trim()) E.contact = 'Enter a contact person.'; if (!isEmail(f.email)) E.email = emailMsg; if (!isPhone(f.phone)) E.phone = phoneMsg; if (!f.category) E.category = 'Choose what you do.'; if (!f.city.trim()) E.city = 'Enter your city.'; if (f.wantsGst && !isGst(f.gst)) E.gst = 'Enter a 15-character GSTIN, or untick the box.'
  const b = (k: 'company' | 'contact' | 'email' | 'phone' | 'city' | 'gst') => ({ value: f[k], error: tried ? E[k] : undefined, onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) })
  return (
    <Page narrow title="Partner registration" back={{ to: '/b2b', label: 'B2B partnerships' }}><Steps steps={FLOW} at={0} />
      <div className="card p-5 tab:p-9" data-spot="register"><div className="flex justify-end"><button type="button" className="lnk min-h-11 text-[0.95rem]" onClick={() => setF({ ...DEMO_PARTNER })}>Fill with Demo Wedding Studio</button></div>
        <div className="mt-2 grid gap-5 tab:grid-cols-2"><Field label="Company name" autoComplete="organization" {...b('company')} /><Field label="Contact person" autoComplete="name" {...b('contact')} /><Field label="Business email" type="email" {...b('email')} /><Field label="Phone number" type="tel" placeholder="98400 20001" {...b('phone')} /><Select label="Partner category" value={f.category} error={tried ? E.category : undefined} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">Choose one</option>{CATS.map((c) => <option key={c}>{c}</option>)}</Select><Field label="Business location" autoComplete="address-level2" {...b('city')} /></div>
        <div className="mt-4"><Tick checked={f.wantsGst} onChange={(v) => setF({ ...f, wantsGst: v })}>I need GST invoices</Tick>{f.wantsGst && <Field label="GSTIN" className="mt-2 max-w-sm" placeholder="33AAAAA0000A1Z5" {...b('gst')} />}</div>
        <Btn className="mt-7" onClick={() => { setTried(true); if (Object.keys(E).length) return; mutate((x) => { x.partner = f }); r.go('/b2b/event') }}>Save and describe the event</Btn></div>
    </Page>
  )
}
export function B2BEventPage() {
  const d = useD(), r = useRouter(), { mutate } = useAct(), e = d.b2bDraft.event, [tried, setTried] = useState(false)
  if (!d.partner) return <NeedPartner />
  const set = (p: Partial<typeof e>) => mutate((x) => { Object.assign(x.b2bDraft.event, p) })
  const E: Record<string, string> = {}
  if (!e.location.trim()) E.location = 'Enter the city or venue.'; if (!e.from) E.from = 'Choose the first event day.'; else if (e.from <= d.clock) E.from = 'Choose a future date.'; if (!e.to) E.to = 'Choose the last event day.'; else if (e.from && e.to < e.from) E.to = 'The last day cannot be before the first.'; if (!(e.count > 0)) E.count = 'Enter how many garments you need.'
  const err = (k: string) => (tried ? E[k] : undefined)
  return (
    <Page narrow title="Tell us about the event" back={{ to: '/b2b/register', label: 'Registration' }}><Steps steps={FLOW} at={1} />
      <div className="card space-y-7 p-5 tab:p-9" data-spot="event">
        <div className="grid gap-5 tab:grid-cols-2"><Select label="Event type" value={e.type} onChange={(x) => set({ type: x.target.value })}>{['Wedding', 'Luxury wedding', 'Corporate event', 'Fashion editorial', 'Film or series', 'Boutique stock', 'Stage production'].map((x) => <option key={x}>{x}</option>)}</Select><Field label="Event location" value={e.location} error={err('location')} onChange={(x) => set({ location: x.target.value })} /><Field label="First event day" type="date" min={d.clock} value={e.from} error={err('from')} onChange={(x) => set({ from: x.target.value, to: e.to && e.to >= x.target.value ? e.to : x.target.value })} /><Field label="Last event day" type="date" min={e.from || d.clock} value={e.to} error={err('to')} onChange={(x) => set({ to: x.target.value })} /><Field label="Garments needed" type="number" min={1} value={e.count || ''} error={err('count')} onChange={(x) => set({ count: Number(x.target.value) })} /><Select label="Budget range" optional value={e.budget} onChange={(x) => set({ budget: x.target.value })}><option value="">Prefer not to say</option>{['Up to ₹2,00,000', '₹2,00,000 to ₹4,00,000', '₹4,00,000 to ₹8,00,000', 'Above ₹8,00,000'].map((x) => <option key={x}>{x}</option>)}</Select></div>
        <Chips label="Rental, purchase or both?" value={e.need} onChange={(v) => set({ need: v as typeof e.need })} options={[{ value: 'rent', label: 'Rental' }, { value: 'buy', label: 'Purchase' }, { value: 'mixed', label: 'Mixed' }]} />
        <Chips label="Delivery preference" value={e.delivery} onChange={(v) => set({ delivery: v })} options={['Deliver to venue', 'Deliver to our studio', 'Collect from atelier'].map((v) => ({ value: v, label: v }))} />
        <Area label="Size requirements" optional value={e.sizes} onChange={(x) => set({ sizes: x.target.value })} placeholder="For example: mostly M and L, two XL sherwanis" />
        <Btn onClick={() => { setTried(true); if (!Object.keys(E).length) r.go('/b2b/collection') }}>Choose garments</Btn>
      </div>
    </Page>
  )
}
export function B2BBuilder() {
  const d = useD(), r = useRouter(), { mutate } = useAct(), ev = d.b2bDraft.event, lines = d.b2bDraft.lines, [add, setAdd] = useState(false), [note, setNote] = useState('')
  if (!d.partner) return <NeedPartner />
  if (!ev.from) return <Page title="Bulk collection"><Empty title="Add your event first" action={<Btn to="/b2b/event">Event details</Btn>}>We need the dates to check which garments are free.</Empty></Page>
  const short = b2bShortages(d, lines, ev, Date.now()), total = lines.reduce((s, l) => s + bulkQty(l), 0), q = buildQuote(d, lines.filter(bulkQty), ev, 0), days = diffDays(ev.from, ev.to) + 3, w = b2bWindow(ev)
  const edit = (id: string, f: (l: BulkLine) => void) => mutate((x) => f(x.b2bDraft.lines.find((l) => l.id === id)!))
  const list = (m: Mode) => d.products.filter((p) => (m === 'rent' ? canRent(p) : canBuy(p)) && !lines.some((l) => l.productId === p.id && l.mode === m))
  return (
    <Page title="Build the collection" back={{ to: '/b2b/event', label: 'Event details' }} intro={`${ev.type} in ${ev.location}, ${longDate(ev.from)}${ev.to !== ev.from ? ` to ${longDate(ev.to)}` : ''}. Rentals run from ${shortDate(w.from)} to ${shortDate(w.to)}.`}><Steps steps={FLOW} at={2} />
      <div className="grid gap-10 desk:grid-cols-[1.7fr_1fr] desk:gap-14">
        <div>
          {!lines.length && <Empty title="No garments yet" action={<Btn onClick={() => setAdd(true)}>Add garments</Btn>}>Choose looks, then set how many you need in each size.</Empty>}
          <ul className="space-y-4" data-spot="bulk">{lines.map((l) => { const p = product(d, l.productId), bad = short.filter((s) => s.lineId === l.id); return (
            <li key={l.id} className="card p-4 tab:p-5"><div className="grid grid-cols-[76px_1fr_auto] gap-4"><Img src={p.images[0].src} alt={p.images[0].alt} pos={p.images[0].pos} className="aspect-[3/4] w-full" /><div><h2 className="!text-[1.45rem]">{p.name}</h2><p className="num mt-1 flex flex-wrap items-center gap-2 text-[0.95rem] text-mute"><Tag tone={l.mode === 'rent' ? 'gold' : 'wine'}>{l.mode === 'rent' ? 'Rental' : 'Purchase'}</Tag>{inr(l.mode === 'rent' ? b2bRentRate(p, days) : p.buyPrice)} each</p></div><button type="button" aria-label={`Remove ${p.name}`} className="grid size-11 place-items-center text-mute hover:text-bad" onClick={() => mutate((x) => { x.b2bDraft.lines = x.b2bDraft.lines.filter((y) => y.id !== l.id) })}><Trash2 size={19} /></button></div>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3">{p.sizes.map((s) => <div key={s}><p className="mb-1 text-sm font-semibold">{s === 'Free' ? 'One size' : s}</p><Qty min={0} max={12} label={`${p.name} size ${s}`} value={l.sizes[s] ?? 0} onChange={(n) => edit(l.id, (x) => { x.sizes[s] = n })} /></div>)}</div>
              {bad.map((s) => <Note key={s.size} tone="bad" className="mt-3">{s.free ? `Only ${s.free} free in size ${s.size} for these dates; you asked for ${s.asked}.` : `Size ${s.size} is not free for these dates.`} <button type="button" className="lnk font-semibold" onClick={() => edit(l.id, (x) => { x.sizes[s.size] = s.free })}>Set to {s.free}</button></Note>)}
              <div className="mt-3 grid items-end gap-x-6 gap-y-2 tab:grid-cols-[auto_1fr]"><Tick checked={l.fitting} onChange={(v) => edit(l.id, (x) => { x.fitting = v })}>Needs fitting</Tick><Field label="Note" optional value={l.note} onChange={(e) => { const v = e.target.value; edit(l.id, (x) => { x.note = v }) }} /></div></li>) })}</ul>
          {lines.length > 0 && <Btn kind="line" className="mt-5" onClick={() => setAdd(true)}>Add more garments</Btn>}
        </div>
        <Estimate q={q} total={total} want={ev.count}><Area className="mt-5" label="Message for your account manager" optional value={note} onChange={(e) => setNote(e.target.value)} /><Btn full kind="wine" className="mt-5" disabled={!total || short.length > 0} onClick={() => { const e = mutate((x) => { const y = submitEnquiry(x); if (y && note.trim()) openTicket(x, 'B2B partnership', note.trim(), y.ref); return y }); if (e) r.go(`/b2b/project/${e.ref}`) }}>Request quotation</Btn>{short.length > 0 && <p role="alert" className="mt-2 text-sm text-bad-d">Adjust the sizes marked in red first.</p>}</Estimate>
      </div>
      {add && <Sheet title="Add garments" onClose={() => setAdd(false)} wide>{(['rent', 'buy'] as Mode[]).filter((m) => ev.need === 'mixed' || ev.need === m).map((m) => <section key={m} className="mb-8"><h3>{m === 'rent' ? 'To rent' : 'To buy'}</h3><ul className="mt-2">{list(m).map((p) => <li key={p.id} className="flex items-center gap-4 border-t border-hair py-2.5"><Img src={p.images[0].src} alt="" pos={p.images[0].pos} className="aspect-[3/4] w-[46px]" /><span className="flex-1"><span className="block font-semibold leading-snug">{p.name}</span><span className="num text-sm text-mute">{inr(m === 'rent' ? b2bRentRate(p, days) : p.buyPrice)}{m === 'buy' && ', demo price'}</span></span><Btn sm kind="line" onClick={() => mutate((x) => { x.b2bDraft.lines.push({ id: nid(x, 'bl-'), productId: p.id, mode: m, sizes: { [p.sizes.includes('M') ? 'M' : p.sizes[0]]: 1 }, note: '', fitting: false }) })}>Add</Btn></li>)}</ul></section>)}</Sheet>}
    </Page>
  )
}
const Estimate = ({ q, total, want, children }: { q: Quote; total: number; want: number; children?: React.ReactNode }) => (
  <aside className="paper h-fit p-5 tab:p-7 desk:sticky desk:top-[160px]" data-spot="estimate"><h2 className="!text-[1.7rem]">Indicative estimate</h2><p className="mt-1 text-sm font-semibold text-wine">Preliminary, at demo prices. Not a quotation.</p>
    <Rows className="mt-3" rows={[['Garments', <span data-testid="pieces">{total} of {want}</span>], ['Rentals', inr(q.rentNet)], ['Purchases', inr(q.buyNet)], ['Fitting', inr(q.fitting)], ['Logistics', inr(q.logistics)], ['Taxes', inr(q.tax)], ['Refundable deposit', inr(q.deposit)]]} /><p className="num mt-1 flex justify-between border-t-2 border-[#1d1814] pt-3 text-[1.15rem] font-bold"><span>Estimate</span><span>{inr(q.total)}</span></p>{children}</aside>
)
const NeedPartner = () => <Page title="Partner portal"><Empty title="Register first" action={<Btn to="/b2b/register">Become a partner</Btn>}>We need a company and a contact before preparing a quotation.</Empty></Page>

export function QuoteSheet({ e, q }: { e: Enquiry; q: Quote }) {
  const d = useD(), cell = 'border-b border-paper-line py-2.5 pr-4 align-top'
  return (
    <div className="paper p-5 tab:p-10" data-spot="quote">
      <div className="flex flex-wrap items-start justify-between gap-5"><img src="images/logo-dark.png" alt="AmazeCloset" className="w-[150px]" /><div className="tab:text-right"><p className="serif text-[1.7rem] leading-none">Quotation, version {q.version}</p><p className="num mt-1 text-paper-mute">{e.ref}</p></div></div>
      <div className="mt-6 grid gap-4 text-[0.95rem] tab:grid-cols-3"><p><span className="block text-paper-mute">Prepared for</span><strong>{e.partner.company}</strong><br />{e.partner.contact}</p><p><span className="block text-paper-mute">Event</span><strong>{e.event.type}</strong><br />{e.event.location}, {shortDate(e.event.from)} to {shortDate(e.event.to)}</p><p><span className="block text-paper-mute">Valid until</span><strong>{longDate(q.validUntil)}</strong><br />Demo pricing</p></div>
      <div tabIndex={0} role="region" aria-label="Scrollable table" className="mt-6 overflow-x-auto"><table className="num w-full min-w-[620px] text-left text-[0.95rem]"><thead><tr className="text-sm text-paper-mute">{['Garment', 'Type', 'Qty', 'Rate', 'Bulk rate', 'Amount'].map((h, i) => <th key={h} scope="col" className={cx('border-b-2 border-[#1d1814] py-2 pr-4 font-semibold', i > 1 && 'text-right')}>{h}</th>)}</tr></thead><tbody>{q.lines.map((l, i) => <tr key={i}><td className={cell}>{product(d, l.productId)?.name}</td><td className={cell}>{l.mode === 'rent' ? 'Rental' : 'Purchase'}</td><td className={cx(cell, 'text-right')}>{l.qty}</td><td className={cx(cell, 'text-right')}>{inr(l.unit)}</td><td className={cx(cell, 'text-right')}>{l.discountPct ? `${l.discountPct}% off` : 'none'}</td><td className={cx(cell, 'text-right font-semibold')}>{inr(l.net)}</td></tr>)}</tbody></table></div>
      <div className="ml-auto mt-3 max-w-sm"><Rows rows={[['Rentals', inr(q.rentNet)], ['Purchases', inr(q.buyNet)], ['Fitting charges', inr(q.fitting)], ['Logistics', inr(q.logistics)], [`Taxes, ${d.config.taxRate}% demo rate`, inr(q.tax)], ['Refundable deposit, rentals only', inr(q.deposit)]]} /><p className="num flex justify-between border-t-2 border-[#1d1814] pt-3 text-[1.2rem] font-bold"><span>Total</span><span data-testid="quote-total">{inr(q.total)}</span></p></div>
      <p className="mt-6 text-[0.95rem]"><strong>Payment terms:</strong> {q.terms}</p>{q.note && <p className="mt-2 text-[0.95rem]"><strong>Note:</strong> {q.note}</p>}
    </div>
  )
}
export function B2BProject({ refId }: { refId: string }) {
  const d = useD(), e = findEnquiry(d, refId), { mutate, say } = useAct(), [rev, setRev] = useState(false), [note, setNote] = useState(''), [ver, setVer] = useState<number | null>(null), [short, setShort] = useState('')
  if (!e) return <Page title="Project not found"><Empty title="Check the reference" action={<Btn to="/b2b/dashboard">Partner dashboard</Btn>}>It may belong to a demo that has since been reset.</Empty></Page>
  const q = e.quotes.at(-1), shown = e.quotes.find((x) => x.version === ver) ?? q, booked = e.milestones.length > 0, pieces = e.lines.reduce((s, l) => s + bulkQty(l), 0), rentPieces = e.lines.filter((l) => l.mode === 'rent').reduce((s, l) => s + bulkQty(l), 0)
  const at = e.stage === 'revision' ? 'quoted' : e.stage, w = b2bWindow(e.event)
  return (
    <Page title={e.event.type} back={{ to: '/b2b/dashboard', label: 'Partner dashboard' }} intro={<><span className="num" data-testid="b2b-ref">{e.ref}</span>, {plural(pieces, 'garment')}, {e.event.location}, {longDate(e.event.from)}</>} aside={<Tag tone="gold">{B2B_LABEL[e.stage]}</Tag>}>
      <div className="grid gap-10 desk:grid-cols-[1fr_300px] desk:gap-14">
        <div className="min-w-0 space-y-10">
          {!q && <section data-spot="enquiry"><Note tone="ok">Your request is with your account manager. A quotation usually takes one working day. In this demo, issue it from the admin panel or the next presentation scene.</Note><h2 className="mt-8 !text-[1.8rem]">What you asked for</h2><Lines e={e} /></section>}
          {q && !booked && <section>
            {e.stage === 'revision' ? <Note className="mb-5">You asked for changes: “{e.revisionNote}”. A new version is being prepared.</Note> : <div className="mb-5 flex flex-wrap items-center gap-3" data-spot="decide"><Btn onClick={() => { const s = mutate((x) => acceptQuote(x, e.ref, Date.now())); if (s.length) setShort(s.map((x) => `${product(d, x.productId).name}, size ${x.size}: ${x.free} free of ${x.asked}`).join('; ')); else say('Quotation accepted. Your garments are reserved.') }}>Accept quotation</Btn><Btn kind="line" onClick={() => setRev(true)}>Request changes</Btn></div>}
            {short && <Note tone="bad" className="mb-5">Some garments were booked since this quotation: {short}. Request changes to adjust them.</Note>}
            {e.quotes.length > 1 && <Chips className="mb-4" hideLabel label="Quotation version" value={String(shown!.version)} onChange={(v) => setVer(Number(v))} options={e.quotes.map((x) => ({ value: String(x.version), label: `Version ${x.version}${x.status === 'superseded' || x.status === 'revision_requested' ? ', replaced' : ''}` }))} />}
            <QuoteSheet e={e} q={shown!} /></section>}
          {booked && <>
            <section data-spot="coordination"><h2 className="!text-[1.9rem]">Coordination</h2>
              <div tabIndex={0} role="region" aria-label="Scrollable table" className="mt-4 overflow-x-auto"><table className="num w-full min-w-[560px] text-left"><thead><tr className="text-sm text-mute">{['Garment', 'Sizes', 'Allocated', 'Status'].map((h) => <th key={h} className="border-b border-line py-2 pr-4 font-semibold">{h}</th>)}</tr></thead><tbody>{e.lines.map((l) => { const res = d.reservations.filter((x) => e.resIds.includes(x.id) && x.productId === l.productId); return <tr key={l.id} className="align-top"><td className="border-b border-hair py-3 pr-4">{product(d, l.productId).name}<span className="block text-sm text-mute">{l.mode === 'rent' ? `Rental, ${shortDate(w.from)} to ${shortDate(w.to)}` : 'Purchase, yours to keep'}</span></td><td className="border-b border-hair py-3 pr-4">{Object.entries(l.sizes).filter(([, n]) => n).map(([s, n]) => <span key={s} className="mr-3 inline-block whitespace-nowrap">{s} × {n}</span>)}</td><td className="border-b border-hair py-3 pr-4 text-sm">{l.mode === 'rent' ? res.map((x) => x.unitId).join(', ') : `${bulkQty(l)} from purchase stock`}</td><td className="border-b border-hair py-3 text-sm">{l.mode === 'buy' ? (B2B_FLOW.indexOf(e.stage) >= 5 ? 'Delivered' : 'Allocated') : e.stage === 'reconciled' ? 'Returned, cleared' : B2B_LABEL[e.stage]}</td></tr> })}</tbody></table></div></section>
            {e.sessions.length > 0 && <section data-spot="sessions"><h2 className="!text-[1.9rem]">Fitting sessions</h2><ul className="mt-3">{e.sessions.map((s, i) => <li key={i} className="num flex flex-wrap items-center justify-between gap-3 border-t border-hair py-3"><span>{s.label}<span className="block text-sm text-mute">{plural(s.pieces, 'piece')}, {longDate(s.date)}, Chennai Atelier</span></span><Tag tone={s.done ? 'ok' : undefined}>{s.done ? 'Completed' : 'Scheduled'}</Tag></li>)}</ul></section>}
            <section data-spot="milestones"><h2 className="!text-[1.9rem]">Payments</h2><ul className="mt-3">{e.milestones.map((m, i) => <li key={i} className="num flex flex-wrap items-center justify-between gap-3 border-t border-hair py-3"><span>{m.label}<span className="block font-semibold">{inr(m.amount)}</span></span>{m.status === 'paid' ? <Tag tone="ok">Received (simulated)</Tag> : <Btn sm kind="line" onClick={() => mutate((x) => payMilestone(x, e.ref, i))}>Mark as paid</Btn>}</li>)}</ul><p className="num mt-3 text-mute">Received {inr(b2bPaid(e))}, outstanding {inr(b2bDue(e))}.</p></section>
            {['collected', 'inspected', 'reconciled'].includes(e.stage) && <section className="paper p-5 tab:p-8" data-spot="reconcile"><h2 className="!text-[1.8rem]">Returns and reconciliation</h2><p className="mt-2 text-paper-mute">Only the {rentPieces} rented garments come back. Purchased pieces stay with you.</p><Rows className="mt-3" rows={[['Rental garments returned', `${rentPieces} of ${rentPieces}`], ['Inspection', e.stage === 'collected' ? 'In progress' : 'Complete'], ['Deposit held', inr(q!.deposit)], ...e.deductions.map((x): [string, string] => [x.label, inr(-x.amount)]), [<strong>{e.stage === 'reconciled' ? 'Deposit returned' : 'Deposit to return'}</strong>, <strong>{inr(q!.deposit - e.deductions.reduce((s, x) => s + x.amount, 0))}</strong>], ['Outstanding balance', inr(b2bDue(e))]]} /></section>}
            <details className="border border-hair"><summary className="flex min-h-[54px] items-center px-5 font-semibold">Accepted quotation</summary><QuoteSheet e={e} q={q!} /></details>
          </>}
        </div>
        <aside data-spot="progress"><h2 className="mb-5 !text-[1.6rem]">Progress</h2><Track steps={B2B_FLOW.map((s, i) => { const n = B2B_FLOW.indexOf(at); return { label: B2B_LABEL[s], state: i < n || (i === n && s === 'reconciled') ? 'done' : i === n ? 'now' : 'next' } })} />
          <div className="mt-8 border-t border-hair pt-5"><p className="font-semibold">Your account manager</p><p className="text-mute">Assigned after approval (demo)</p><A to="/support" className="lnk mt-2 inline-block">Send a message</A></div></aside>
      </div>
      {rev && <Sheet title="Request changes" onClose={() => setRev(false)} foot={<Btn full disabled={!note.trim()} onClick={() => { mutate((x) => requestRevision(x, e.ref, note.trim())); setRev(false); say('Your changes are with the account manager.') }}>Send request</Btn>}><Area label="What should change?" value={note} onChange={(x) => setNote(x.target.value)} placeholder="For example: a better rate on the sherwanis, or earlier fittings" /></Sheet>}
    </Page>
  )
}
const Lines = ({ e }: { e: Enquiry }) => { const d = useD(); return <ul className="mt-3">{e.lines.map((l) => <li key={l.id} className="flex items-center gap-4 border-t border-hair py-3"><Img src={product(d, l.productId).images[0].src} alt="" className="aspect-[3/4] w-[52px]" /><span className="flex-1"><span className="block font-semibold">{product(d, l.productId).name}</span><span className="num text-sm text-mute">{(Object.entries(l.sizes) as [Size, number][]).filter(([, n]) => n).map(([s, n]) => `${s} × ${n}`).join(', ')}{l.note && `. ${l.note}`}</span></span><Tag tone={l.mode === 'rent' ? 'gold' : 'wine'}>{l.mode === 'rent' ? 'Rental' : 'Purchase'}</Tag></li>)}</ul> }

export function B2BDashboard() {
  const d = useD(), r = useRouter(), { mutate } = useAct(), es = d.enquiries
  if (!d.partner) return <NeedPartner />
  const booked = es.filter((e) => e.milestones.length), sum = (f: (e: Enquiry) => number) => es.reduce((s, e) => s + f(e), 0)
  const again = (e: Enquiry) => { mutate((x) => { x.b2bDraft = { event: { ...blankEvent(), ...e.event, from: '', to: '' }, lines: structuredClone(e.lines) } }); r.go('/b2b/event') }
  const row = (e: Enquiry, right: React.ReactNode) => <li key={e.ref}><A to={`/b2b/project/${e.ref}`} className="flex flex-wrap items-center justify-between gap-3 border-t border-hair py-4 hover:bg-cocoa"><span><span className="serif block text-[1.35rem] leading-tight">{e.event.type}, {e.event.location}</span><span className="num text-[0.95rem] text-mute">{e.ref}, {plural(e.lines.reduce((s, l) => s + bulkQty(l), 0), 'garment')}</span></span><span className="num text-right">{right}</span></A></li>
  const sec = (title: string, body: React.ReactNode, spot?: string) => <section data-spot={spot}><h2 className="mb-3 !text-[1.7rem]">{title}</h2>{body}</section>
  const none = (x: string) => <p className="border-t border-hair py-4 text-mute">{x}</p>
  return (
    <Page title={d.partner.company} intro={`${d.partner.category}, ${d.partner.city}`} aside={<Btn onClick={() => { mutate((x) => { x.b2bDraft = { event: blankEvent(), lines: [] } }); r.go('/b2b/event') }}>New request</Btn>}>
      <ul className="mb-12 grid grid-cols-2 border-l border-t border-hair desk:grid-cols-4" data-spot="dash">{[['Active enquiries', String(es.filter((e) => !e.milestones.length).length)], ['Confirmed projects', String(booked.length)], ['Paid', inr(sum(b2bPaid))], ['Outstanding', inr(sum(b2bDue))]].map(([l, v]) => <li key={l} className="border-b border-r border-hair p-5"><span className="num block text-[1.6rem] font-semibold leading-none">{v}</span><span className="mt-1.5 block text-mute">{l}</span></li>)}</ul>
      <div className="grid gap-12 desk:grid-cols-2 desk:gap-x-16">
        {sec('Enquiries and quotations', es.filter((e) => !e.milestones.length).length ? <ul>{es.filter((e) => !e.milestones.length).map((e) => row(e, <Tag tone="gold">{B2B_LABEL[e.stage]}</Tag>))}</ul> : none('No open enquiries.'))}
        {sec('Confirmed orders', booked.length ? <ul>{booked.map((e) => row(e, <Tag tone="ok">{B2B_LABEL[e.stage]}</Tag>))}</ul> : none('Accept a quotation to confirm an order.'))}
        {sec('Upcoming deliveries', booked.length ? <ul>{booked.map((e) => row(e, <span className="text-sm text-mute">Deliver {shortDate(b2bWindow(e.event).from)}<br />Collect rentals {shortDate(b2bWindow(e.event).to)}</span>))}</ul> : none('Nothing scheduled.'))}
        {sec('Rental collections and purchases', booked.length ? <Rows rows={booked.flatMap((e) => e.lines.map((l): [string, string] => [product(d, l.productId).name, `${bulkQty(l)} ${l.mode === 'rent' ? 'rented' : 'bought'}`]))} /> : none('Nothing allocated yet.'))}
        {sec('Invoices', booked.length ? <Rows rows={booked.flatMap((e) => e.milestones.map((m): [string, React.ReactNode] => [m.label, <>{inr(m.amount)} <Tag tone={m.status === 'paid' ? 'ok' : undefined}>{m.status}</Tag></>]))} /> : none('Invoices appear with a confirmed order.'))}
        {sec('Book again', booked.length ? <ul>{booked.map((e) => <li key={e.ref} className="flex items-center justify-between gap-3 border-t border-hair py-3"><span>{e.event.type}<span className="num block text-sm text-mute">{e.ref}</span></span><Btn sm kind="line" onClick={() => again(e)}>Repeat with new dates</Btn></li>)}</ul> : none('Repeat a past collection with new dates.'))}
      </div>
    </Page>
  )
}
