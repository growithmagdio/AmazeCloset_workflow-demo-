import { useState } from 'react'
import { useAct, useD } from '@/lib/store'
import { A, useRouter } from '@/lib/router'
import { useT } from '@/lib/i18n'
import type { Appointment, Size } from '@/lib/types'
import { allRentals, bookAppointment, openTicket, product, slotsFor } from '@/lib/engine'
import { inr, longDate, plural, shortDate, weekday } from '@/lib/format'
import { BRAND } from '@/lib/brand'
import { emailMsg, isEmail, isPhone, phoneMsg } from '@/lib/validators'
import { Area, Btn, Chips, Empty, Field, Img, Note, Page, Rows, Select, Tag, cx } from '@/ui/kit'
import { Grid, SizeGuide, pdp } from '@/components/shop'
import { PurchaseRow, RentalRow } from './Track'
import { useConcierge } from '@/components/Concierge'
import { InvoiceSheet } from '@/components/Invoice'

export function WishlistPage() {
  const d = useD(), t = useT()
  return <Page title={t('Wishlist')}>{d.wishlist.length ? <Grid items={d.wishlist.map((i) => product(d, i)).filter(Boolean)} /> : <Empty title="Nothing saved yet" action={<Btn to="/shop">{t('Explore all collections')}</Btn>}>Tap the heart on any piece to keep it here.</Empty>}</Page>
}

/* ------------------------------------------------ fitting hub ------------------------------------------------- */
export function FittingPage() {
  const d = useD(), t = useT(), chat = useConcierge(), { mutate, say } = useAct(), [dept, setDept] = useState<'women' | 'men'>('women'), [m, setM] = useState<Record<string, string>>(d.account.measurements)
  const opts = [
    ['Standard sizing', 'Pick a size and book at once.', 'images/zohra-detail.webp', '/shop', 'Browse sizes'], ['Small alterations', `Hem, waist, sleeve or blouse, from ${inr(Math.min(...d.config.alterations.map((a) => a.price)))}. Reversible on rentals.`, 'images/raghav-detail.webp', '/shop?mode=rent', 'Choose a piece'],
    ['Atelier fitting', 'An hour with a tailor, by appointment.', 'images/atelier-fitting.webp', '/book-fitting?kind=atelier', 'Book a visit'], ['Video consultation', 'Measure together from home, in thirty minutes.', 'images/alisha-detail.webp', '/book-fitting?kind=virtual', 'Book a call'],
    ['Personal styling', 'Looks for you, your partner or the family.', 'images/entourage.webp', '/book-fitting?kind=styling', 'Meet a stylist'],
  ] as const
  return (
    <Page title={t('Fitting and styling')} intro="All of this is optional. You can rent or buy in a standard size without speaking to anyone.">
      <ul className="grid gap-x-5 gap-y-9 tab:grid-cols-2 desk:grid-cols-5" data-spot="fit-options">{opts.map(([title, text, img, to, cta]) => <li key={title} className="flex flex-col"><Img src={img} alt="" className="aspect-[4/3] w-full desk:aspect-[3/4]" /><h2 className="mt-4 !text-[1.55rem]">{title}</h2><p className="mb-3 mt-1 text-[0.95rem] text-mute">{text}</p><A to={to} className="lnk mt-auto inline-flex min-h-11 items-center font-semibold">{cta}</A></li>)}</ul>
      <div className="mt-20 grid gap-12 desk:grid-cols-2 desk:gap-20">
        <section aria-labelledby="sg" data-spot="size-guide"><h2 id="sg">{t('Size guide')}</h2><Chips className="my-5" hideLabel label="Department" value={dept} onChange={(v) => setDept(v as 'women' | 'men')} options={[{ value: 'women', label: 'Womenswear' }, { value: 'men', label: 'Menswear' }]} /><SizeGuide dept={dept} /></section>
        <section aria-labelledby="ms" className="card h-fit p-5 tab:p-8" data-spot="measure"><h2 id="ms">Save your measurements</h2><p className="mt-2 text-mute">Optional. They stay in this browser and fill in fitting forms for you.</p><div className="mt-5 grid grid-cols-2 gap-4">{[['bust', 'Bust or chest'], ['waist', 'Waist'], ['hip', 'Hip'], ['height', 'Height']].map(([k, l]) => <Field key={k} label={`${l} (in)`} optional inputMode="decimal" value={m[k] ?? ''} onChange={(e) => setM({ ...m, [k]: e.target.value.replace(/[^\d.]/g, '') })} />)}</div><div className="mt-6 flex flex-wrap gap-3"><Btn onClick={() => { mutate((x) => { x.account.measurements = m }); say('Measurements saved in this browser.') }}>Save measurements</Btn><Btn kind="line" onClick={() => chat.open('sizing')}>{t('Ask a Stylist')}</Btn></div></section>
      </div>
    </Page>
  )
}
const KINDS: { v: Appointment['kind']; l: string; n: string }[] = [{ v: 'atelier', l: 'Atelier fitting', n: '60 minutes with a tailor' }, { v: 'virtual', l: 'Video consultation', n: '30 minutes, by video' }, { v: 'styling', l: 'Personal styling', n: '45 minutes with a stylist' }]
export function BookFittingPage() {
  const d = useD(), r = useRouter(), { mutate } = useAct(), pid = r.q.get('for') ?? '', back = r.q.get('back')
  const [kind, setKind] = useState<Appointment['kind']>((r.q.get('kind') as Appointment['kind']) || 'atelier'), [at, setAt] = useState(d.config.ateliers[0].id), [date, setDate] = useState(''), [slot, setSlot] = useState(''), [subject, setSubject] = useState(pid || 'Womenswear'), [notes, setNotes] = useState(''), [tried, setTried] = useState(false)
  const done = d.appointments.find((x) => x.ref === r.q.get('booked')) ?? null
  const slots = slotsFor(d, date, at, kind), c = d.checkout.contact, p = d.products.find((x) => x.id === pid)
  const E: Record<string, string> = {}
  if (!date) E.date = 'Choose a date.'; else if (weekday(date) === 2) E.date = 'The atelier is closed on Tuesdays. Choose another day.'; else if (date < d.clock) E.date = 'Choose a date from today onward.'
  if (!E.date && !slots.includes(slot)) E.slot = slots.length ? 'Choose a time.' : 'This day is full. Choose another date.'
  if (c.name.trim().length < 2) E.name = 'Enter your name.'; if (!isPhone(c.phone)) E.phone = phoneMsg; if (c.email && !isEmail(c.email)) E.email = emailMsg
  const err = (k: string) => (tried ? E[k] : undefined), setC = (k: 'name' | 'phone' | 'email') => (e: { target: { value: string } }) => { const v = e.target.value; mutate((x) => { x.checkout.contact[k] = v }) }
  if (done) {
    const place = d.config.ateliers.find((a) => a.id === done.atelierId)!
    return <Page narrow title="Your appointment is booked"><div className="paper p-6 tab:p-10" data-spot="appt"><p className="num text-[1.15rem] font-bold" data-testid="appt-ref">{done.ref}</p><Rows className="mt-4" rows={[['Type', KINDS.find((k) => k.v === done.kind)!.l], ['When', `${longDate(done.date)}, ${done.slot}`], ['Where', done.kind === 'virtual' ? 'A video link would be sent on WhatsApp' : `${place.name}, ${place.area}`], ['About', done.subject], ['Name', done.contact.name]]} /><p className="mt-4 text-sm text-paper-mute">Simulated confirmation. No message was sent.</p></div><div className="mt-6 flex flex-wrap gap-3">{back ? <Btn to={back}>Return to my reservation</Btn> : p ? <Btn to={pdp(p)}>Return to {p.name}</Btn> : <Btn to="/shop">Browse the collection</Btn>}{d.cart.length > 0 && !back && <Btn kind="line" to="/bag">Go to my bag</Btn>}<Btn kind="line" to="/account">See my appointments</Btn></div></Page>
  }
  return (
    <Page title="Book a fitting" back={back ? { to: back, label: 'Back to my reservation' } : p ? { to: pdp(p), label: p.name } : undefined} intro="Your bag and your selections stay exactly as they are.">
      <div className="grid gap-10 desk:grid-cols-[1.4fr_1fr] desk:gap-16">
        <div className="space-y-9">
          <div role="radiogroup" aria-label="Appointment type" className="grid gap-3 tab:grid-cols-3" data-spot="kind">{KINDS.map((k) => <button key={k.v} type="button" role="radio" aria-checked={kind === k.v} onClick={() => { setKind(k.v); setSlot('') }} className={cx('border p-4 text-left', kind === k.v ? 'border-gold bg-gold/10' : 'border-hair hover:border-gold/60')}><span className="block font-bold">{k.l}</span><span className="text-sm text-mute">{k.n}</span></button>)}</div>
          <div className="grid gap-5 tab:grid-cols-2" data-spot="when">{kind !== 'virtual' && <Select label="Atelier" value={at} onChange={(e) => { setAt(e.target.value); setSlot('') }}>{d.config.ateliers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>}<Field label="Date" type="date" min={d.clock} value={date} error={err('date') ?? (date && E.date ? E.date : undefined)} onChange={(e) => { setDate(e.target.value); setSlot('') }} hint="Open every day except Tuesday." /></div>
          {date && !E.date && <div><Chips label={`Times on ${longDate(date)}`} value={slot} onChange={setSlot} options={['11:00 am', '12:30 pm', '2:30 pm', '4:00 pm', '5:30 pm'].map((s) => ({ value: s, label: s, off: !slots.includes(s), title: slots.includes(s) ? undefined : 'Already booked' }))} />{err('slot') && <p role="alert" className="mt-2 text-sm text-bad">{err('slot')}</p>}</div>}
          <Select label="What is it about?" value={subject} onChange={(e) => setSubject(e.target.value)}><optgroup label="Category"><option>Womenswear</option><option>Menswear</option><option>Jewellery and accessories</option><option>Family or entourage</option></optgroup><optgroup label="A specific piece">{d.products.filter((x) => x.dept !== 'Jewellery').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup></Select>
          <div className="grid gap-5 tab:grid-cols-2" data-spot="who"><Field label="Full name" autoComplete="name" value={c.name} error={err('name')} onChange={setC('name')} /><Field label="Mobile number" type="tel" inputMode="tel" placeholder="98400 12345" value={c.phone} error={err('phone')} onChange={setC('phone')} /><Field className="tab:col-span-2" label="Email" optional type="email" value={c.email} error={err('email')} onChange={setC('email')} /></div>
          <Area label="Anything we should know?" optional value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Heel height, sleeve preferences, who else is coming" />
          <Btn onClick={() => { setTried(true); if (Object.keys(E).length) return; const s = d.products.find((x) => x.id === subject)?.name ?? subject; const a = mutate((x) => bookAppointment(x, { kind, atelierId: at, date, slot, subject: s, contact: { ...x.checkout.contact }, notes })); if (a) { const q = new URLSearchParams({ booked: a.ref }); if (pid) q.set('for', pid); if (back) q.set('back', back); r.go(`/book-fitting?${q}`) } }}>Confirm appointment</Btn>
        </div>
        <aside className="hidden desk:block"><Img src={p ? p.images[0].src : 'images/atelier-fitting.webp'} alt={p ? p.images[0].alt : 'A tailor pinning a lehenga in the atelier'} className="aspect-[3/4] w-full" />{p && <p className="serif mt-3 text-[1.4rem]">{p.name}</p>}</aside>
      </div>
    </Page>
  )
}

/* ------------------------------------------------ support, policies ------------------------------------------- */
export function SupportPage() {
  const d = useD(), chat = useConcierge(), { mutate, say } = useAct(), [topic, setTopic] = useState('My rental'), [about, setAbout] = useState(''), [msg, setMsg] = useState(''), [bad, setBad] = useState(false)
  const refs = d.orders.filter((o) => o.owner === 'session').map((o) => o.ref)
  return (
    <Page title="Support" intro="Ask anything, before or after you order.">
      <div className="grid gap-12 desk:grid-cols-[1.2fr_1fr] desk:gap-20">
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (!msg.trim()) return setBad(true); const ref = mutate((x) => openTicket(x, topic, msg.trim(), about || 'General', x.checkout.contact)); setMsg(''); setBad(false); say(`Logged as ${ref}. Nothing was sent.`) }}>
          <Select label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>{['My rental', 'My purchase', 'Fitting and size', 'Deposit and refund', 'Delivery', 'B2B partnership', 'Something else'].map((x) => <option key={x}>{x}</option>)}</Select>
          {refs.length > 0 && <Select label="Order" optional value={about} onChange={(e) => setAbout(e.target.value)}><option value="">Not about an order</option>{refs.map((x) => <option key={x}>{x}</option>)}</Select>}
          <Area label="Your message" value={msg} onChange={(e) => setMsg(e.target.value)} error={bad && !msg.trim() ? 'Write a short message first.' : undefined} /><div className="flex flex-wrap gap-3"><Btn type="submit">Send message</Btn><Btn kind="line" onClick={() => chat.open('')}>Open the concierge chat</Btn></div>
        </form>
        <div><h2 className="!text-[1.8rem]">Reach us</h2><Rows className="mt-2" rows={[['Phone', `${BRAND.phone} (${BRAND.phoneNote})`], ['Email', BRAND.email], ...d.config.ateliers.map((a): [string, string] => [a.name, a.hours])]} />
          <h2 className="mt-10 !text-[1.8rem]">Your enquiries</h2>{d.tickets.length ? <ul className="mt-2">{d.tickets.map((x) => <li key={x.ref} className="border-t border-hair py-3"><p className="flex items-center justify-between gap-3 font-semibold"><span className="num">{x.ref}</span><Tag>{x.status === 'open' ? 'Open' : 'Answered'}</Tag></p><p className="text-sm text-mute">{x.topic}, {x.about}, {shortDate(x.at)}</p><p className="mt-1 text-[0.95rem]">{x.message}</p></li>)}</ul> : <p className="mt-2 text-mute">Messages you send will be listed here.</p>}</div>
      </div>
      <section className="mt-20" aria-labelledby="faq"><h2 id="faq">Common questions</h2><div className="mt-6 border-t border-hair">{[
        ['How far ahead should I reserve?', 'Three to eight weeks is comfortable for bridal pieces, because it leaves time for a fitting. Shorter dates work if the calendar shows them free.'], ['What does a 3-day rental cover?', 'Delivery the day before your event, the event itself, and the return the day after.'], ['Do I need to clean the garment?', 'No. Please return it as worn. Cleaning is part of the rental.'],
        ['When do I get my deposit back?', 'After we receive and inspect the garment, usually within five days of its return. Any deduction is shown to you first.'], ['Can I rent and buy in one order?', 'Yes. You pay once, and we track the rental and the purchase separately.'],
      ].map(([q, a]) => <details key={q} className="group border-b border-hair"><summary className="flex min-h-[58px] list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-xl text-gold transition-transform group-open:rotate-45">+</span></summary><p className="max-w-[70ch] pb-5 text-mute">{a}</p></details>)}</div></section>
    </Page>
  )
}
export function PoliciesPage() {
  const d = useD(), c = d.config
  const block = (title: string, items: [string, string][]) => <section className="paper p-6 tab:p-10"><h2>{title}</h2><dl className="mt-5">{items.map(([k, v]) => <div key={k} className="grid gap-1 border-t border-paper-line py-4 desk:grid-cols-[190px_1fr]"><dt className="font-semibold">{k}</dt><dd className="text-paper-mute">{v}</dd></div>)}</dl></section>
  return <Page title="Policies" intro="Demo policies, set in the admin panel. The business must approve the final wording before launch."><div className="grid gap-6">
    {block('Renting', [['Rental periods', `${c.durations.join(', ')} days. Your event sits in the middle, so a 3-day rental covers the day before, the day, and the day after.`], ['Deposit', 'Held separately from the rental charge and released after inspection, less any late fee or documented repair. A full refund depends on the garment’s condition and an on-time return.'], ['Late return', `${inr(c.lateFeePerDay)} a day, taken from the deposit.`], ['Cancellation', `Free up to ${c.cancelDays} days before delivery.`], ['Alterations', 'Reversible only. A custom fit needs a tailor’s confirmation.'], ['Preparation', `We keep ${plural(c.prepBuffer, 'day')} before and ${plural(c.cleaningBuffer, 'day')} after every rental for preparation and cleaning.`]])}
    {block('Buying', [['Returns', `Ask within ${c.returnDays} days of delivery. The piece must be unworn.`], ['Exchanges', c.exchangeAllowed ? 'Exchange for another size while stock lasts.' : 'Exchanges are not offered at present.'], ['Altered pieces', c.alteredReturnable ? 'Can be returned.' : 'Cannot be returned. Our tailors can correct the fit.'], ['Deposit', 'None. A purchase is yours from the day it arrives.']])}
  </div></Page>
}

/* ------------------------------------------------ account ------------------------------------------------------ */
const TABS = ['Overview', 'Rentals', 'Purchases', 'Refunds and returns', 'Fittings', 'Invoices', 'Messages', 'Profile'] as const
export function AccountPage() {
  const d = useD(), r = useRouter(), t = useT(), { mutate, say } = useAct(), tab = TABS.find((x) => x === r.q.get('tab')) ?? 'Overview', a = d.account, [inv, setInv] = useState('')
  const os = d.orders.filter((o) => o.owner === 'session'), rs = allRentals({ ...d, orders: os }), ps = os.flatMap((o) => (o.purchase ? [o.purchase] : [])), ap = d.appointments.filter((x) => x.owner === 'session'), reqs = ps.flatMap((p) => p.requests)
  const none = (x: string) => <p className="border border-hair p-6 text-mute">{x}</p>
  const sizeSel = (k: 'women' | 'men', label: string) => <Select label={label} value={a.sizes[k]} onChange={(e) => { const v = e.target.value as Size | ''; mutate((x) => { x.account.sizes[k] = v; if (v) x.prefs.size = v }) }}><option value="">Not set</option>{['XS', 'S', 'M', 'L', 'XL'].map((s) => <option key={s}>{s}</option>)}</Select>
  const body = {
    Overview: <div className="space-y-10">
      {!a.created && <Note className="flex flex-wrap items-center justify-between gap-4"><span>You are browsing as a guest. Orders are saved in this browser. An account is optional.</span><Btn sm kind="line" onClick={() => { mutate((x) => { x.account = { ...x.account, created: true, ...x.checkout.contact } }); r.go('/account?tab=Profile') }}>Create a demo account</Btn></Note>}
      {d.cart.length > 0 && <Note className="flex flex-wrap items-center justify-between gap-3"><span>{plural(d.cart.length, 'piece')} waiting in your bag, with dates and sizes saved.</span><A to="/bag" className="lnk font-semibold">Resume</A></Note>}
      <ul className="grid grid-cols-2 border-l border-t border-hair desk:grid-cols-4">{([['Active rentals', rs.filter((x) => x.stage !== 'refunded').length, 'Rentals'], ['Purchases', ps.length, 'Purchases'], ['Fittings', ap.length, 'Fittings'], ['Wishlist', d.wishlist.length, '']] as const).map(([l, n, to]) => <li key={l}><A to={to ? `/account?tab=${encodeURIComponent(to)}` : '/wishlist'} className="block border-b border-r border-hair p-5 hover:bg-cocoa"><span className="num block text-[2rem] font-semibold leading-none">{n}</span><span className="mt-1 block text-mute">{l}</span></A></li>)}</ul>
      {rs.length > 0 ? <section><h2 className="!text-[1.8rem]">Next up</h2><ul className="mt-2 border-t border-hair">{rs.slice(0, 2).map((x) => <RentalRow key={x.ref} r={x} />)}</ul></section> : os.length === 0 && <Empty title="Your first look awaits" action={<Btn to="/find">{t('Find My Look')}</Btn>}>Once you rent or buy, everything about it is kept here.</Empty>}
    </div>,
    Rentals: rs.length ? <ul className="border-t border-hair">{rs.map((x) => <RentalRow key={x.ref} r={x} />)}</ul> : none('No rentals yet.'),
    Purchases: ps.length ? <ul className="border-t border-hair">{ps.map((x) => <PurchaseRow key={x.ref} p={x} />)}</ul> : none('No purchases yet.'),
    'Refunds and returns': <div className="space-y-8"><section><h2 className="!text-[1.7rem]">Rental deposits</h2>{rs.length ? <Rows className="mt-2" rows={rs.map((x) => [<A to={`/rental/${x.ref}/return`} className="lnk">{x.line.name}</A>, x.stage === 'refunded' ? `${inr(x.refunded)} refunded` : `${inr(x.deposit)} held`])} /> : none('No deposits held.')}</section><section><h2 className="!text-[1.7rem]">Purchase returns and exchanges</h2>{reqs.length ? <Rows className="mt-2" rows={reqs.map((x) => [<A to={`/order/${ps.find((p) => p.requests.includes(x))!.ref}`} className="lnk">{x.name}</A>, `${x.type === 'return' ? `Return, ${inr(x.amount)}` : `Exchange to ${x.newSize}`}, ${x.stage}`])} /> : none('No requests.')}</section></div>,
    Fittings: ap.length ? <ul>{ap.map((x) => <li key={x.ref} className="flex flex-wrap items-center justify-between gap-3 border-t border-hair py-4"><span><span className="block font-semibold">{KINDS.find((k) => k.v === x.kind)!.l}, {longDate(x.date)}, {x.slot}</span><span className="num text-sm text-mute">{x.ref}, {x.subject}</span></span><span className="flex items-center gap-3"><Tag tone={x.status === 'cancelled' ? 'bad' : 'ok'}>{x.status}</Tag>{x.status !== 'cancelled' && <button type="button" className="lnk min-h-11" onClick={() => mutate((y) => { y.appointments.find((z) => z.ref === x.ref)!.status = 'cancelled' })}>Cancel</button>}</span></li>)}</ul> : <Empty title="No appointments" action={<Btn to="/book-fitting">{t('Book a fitting')}</Btn>}>Fittings and styling sessions will appear here.</Empty>,
    Invoices: os.length ? <ul>{os.map((o) => <li key={o.ref} className="flex items-center justify-between gap-3 border-t border-hair py-3"><span><span className="num block font-semibold">{o.ref}</span><span className="num text-sm text-mute">{longDate(o.createdAt)}, {inr(o.totals.total)}</span></span><Btn sm kind="line" onClick={() => setInv(o.ref)}>View</Btn></li>)}</ul> : none('Invoices appear after your first order.'),
    Messages: d.notes.length ? <div><Note className="mb-4">Previews of messages a customer would receive. None of these were sent.</Note><ul>{d.notes.map((n) => <li key={n.id} className="border-t border-hair py-4"><p className="flex justify-between gap-4 text-sm text-mute"><span>{n.channel}, <span className="num">{n.ref}</span></span><span className="num">{shortDate(n.at)}</span></p><p className="mt-1">{n.body}</p></li>)}</ul></div> : none('No messages yet.'),
    Profile: <form className="max-w-2xl space-y-5" onSubmit={(e) => { e.preventDefault(); mutate((x) => { x.account.created = true; x.checkout.contact = { name: x.account.name, phone: x.account.phone, email: x.account.email } }); say('Profile saved in this browser.') }}><div className="grid gap-5 tab:grid-cols-2">{(['name', 'phone', 'email'] as const).map((k) => <Field key={k} label={{ name: 'Full name', phone: 'Mobile number', email: 'Email' }[k]} value={a[k]} onChange={(e) => { const v = e.target.value; mutate((x) => { x.account[k] = v }) }} />)}</div><div className="grid gap-5 tab:grid-cols-2">{sizeSel('women', 'Saved womenswear size')}{sizeSel('men', 'Saved menswear size')}</div><Btn type="submit">Save profile</Btn></form>,
  }[tab]
  return (
    <Page title={a.created && a.name ? `Namaste, ${a.name.split(' ')[0]}` : t('Account')}>
      <div className="grid gap-8 desk:grid-cols-[220px_1fr] desk:gap-14">
        <nav aria-label="Account" className="scroller -mx-[clamp(1.15rem,4cqw,3rem)] gap-2 px-[clamp(1.15rem,4cqw,3rem)] desk:mx-0 desk:block desk:px-0">{TABS.map((x) => <A key={x} to={x === 'Overview' ? '/account' : `/account?tab=${encodeURIComponent(x)}`} aria-current={x === tab ? 'page' : undefined} className={cx('flex min-h-11 items-center whitespace-nowrap px-3 desk:border-b desk:border-hair desk:px-0', x === tab ? 'font-semibold text-gold-2 border-b-2 border-gold' : 'text-mute hover:text-ivory')}>{x}</A>)}</nav>
        <div key={tab} className="fade min-w-0">{body}</div>
      </div>
      {inv && <InvoiceSheet o={os.find((o) => o.ref === inv)!} onClose={() => setInv('')} />}
    </Page>
  )
}
