import { useState } from 'react'
import { A, useRouter } from '@/lib/router'
import { useAct, useD } from '@/lib/store'
import { useT } from '@/lib/i18n'
import { COLOURS, OCC } from '@/lib/catalog'
import { findLooks, type Look } from '@/lib/recommend'
import { inr, longDate, plural, shortDate } from '@/lib/format'
import type { Prefs, Size } from '@/lib/types'
import { Btn, Chips, Empty, Field, Img, Note, Page, Steps, cx } from '@/ui/kit'
import { DurationPicker, PinCheck, WishButton, pdp } from '@/components/shop'

const TITLES = ['Occasion', 'You', 'Date and delivery', 'Taste']
export function FindPage() {
  const d = useD(), t = useT(), r = useRouter(), { mutate } = useAct(), f = d.prefs
  const at = Math.min(3, Number(r.q.get('step') ?? 0)), results = r.q.get('results') === '1'
  const set = (p: Partial<Prefs>) => mutate((x) => { Object.assign(x.prefs, p) })
  const n = findLooks(d).length
  if (results) return <Results />
  const go = (i: number) => r.go(i > 3 ? '/find?results=1' : `/find?step=${i}`)
  return (
    <Page narrow title={t('Find My Look')} intro="Answer what you can and skip the rest. Nothing here is required.">
      <Steps steps={TITLES} at={at} />
      <div className="card fade p-5 tab:p-9" key={at} data-spot="find">
        {at === 0 && <div className="space-y-8">
          <Chips label="Would you like to rent or buy?" value={f.intent ?? ''} onChange={(v) => set({ intent: v as Prefs['intent'] })} options={[{ value: 'rent', label: 'Rent' }, { value: 'buy', label: 'Buy' }, { value: 'unsure', label: 'Not sure yet' }]} />
          <Chips label="What is the occasion?" value={f.occasion} onChange={(v) => set({ occasion: v === f.occasion ? '' : v })} options={OCC.map((o) => ({ value: o, label: t(o) }))} />
        </div>}
        {at === 1 && <div className="space-y-8">
          <Chips label="Who is it for?" value={f.audience} onChange={(v) => set({ audience: v === f.audience ? '' : v })} options={['Bride', 'Groom', 'Wedding Guest', 'Other'].map((v) => ({ value: v, label: v === 'Wedding Guest' ? 'Wedding guest' : v }))} />
          <Chips label="Which size do you usually wear?" value={f.size || 'none'} onChange={(v) => set({ size: v === 'none' ? '' : (v as Size) })} options={[...['XS', 'S', 'M', 'L', 'XL'].map((v) => ({ value: v, label: v })), { value: 'none', label: 'Not sure' }]} />
          {!f.size && <p className="text-[0.95rem] text-mute">That is fine. We will show every size, and you can check the <A to="/fitting" className="lnk">size guide</A> later.</p>}
        </div>}
        {at === 2 && <div className="space-y-7">
          <div className="grid gap-6 tab:grid-cols-2"><Field label={f.intent === 'buy' ? 'Event date' : 'Event date'} optional type="date" min={d.clock} value={f.eventDate} onChange={(e) => set({ eventDate: e.target.value })} hint={f.intent === 'buy' ? 'Used only to check that delivery arrives in time.' : 'We check the full rental period, not just the day.'} />
            {f.intent !== 'buy' && <DurationPicker value={f.duration} onChange={(v) => set({ duration: v })} />}</div>
          <Chips label="How would you like to receive it?" value={f.fulfil} onChange={(v) => set({ fulfil: v as Prefs['fulfil'] })} options={[{ value: 'delivery', label: 'Deliver to me' }, { value: 'pickup', label: 'Collect from an atelier' }]} />
          {f.fulfil === 'delivery' && <PinCheck mode={f.intent === 'buy' ? 'buy' : 'rent'} />}
        </div>}
        {at === 3 && <div className="space-y-8">
          <Chips label="Do you have a budget in mind?" value={String(f.budget)} onChange={(v) => set({ budget: Number(v) })} options={[{ value: '0', label: 'No limit' }, ...(f.intent === 'buy' ? [30000, 60000, 130000] : [10000, 15000, 20000]).map((v) => ({ value: String(v), label: <span className="num">Up to {inr(v)}</span> }))]} />
          <Chips label="Any colour you love?" value={f.colour} onChange={(v) => set({ colour: v === f.colour ? '' : v })} options={['Burgundy', 'Ivory', 'Champagne', 'Emerald', 'Midnight', 'Marigold', 'Sage', 'Rose'].map((c) => ({ value: c, label: <><span aria-hidden className="size-4 rounded-full border border-white/30" style={{ background: COLOURS[c] }} />{c}</> }))} />
        </div>}
        <div className="mt-9 flex flex-wrap items-center gap-3 border-t border-hair pt-6">
          {at > 0 && <Btn kind="line" onClick={() => go(at - 1)}>Back</Btn>}
          <Btn onClick={() => go(at + 1)}>{at === 3 ? `Show ${plural(n, 'look')}` : 'Continue'}</Btn>
          <button type="button" className="lnk px-2" onClick={() => go(at + 1)}>Skip</button>
          <p className="num ml-auto text-[0.95rem] text-mute" aria-live="polite">{plural(n, 'look')} {n === 1 ? 'matches' : 'match'} so far</p>
        </div>
      </div>
      <p className="mt-6 text-center"><A to="/shop" className="lnk">Skip this and explore the collection</A></p>
    </Page>
  )
}
function Results() {
  const d = useD(), f = d.prefs, looks = findLooks(d), [bySize] = useState(f.size)
  const facts = [f.intent === 'rent' ? 'Rent' : f.intent === 'buy' ? 'Buy' : 'Rent or buy', f.occasion, f.audience, f.size && `Size ${f.size}`, f.eventDate && longDate(f.eventDate), f.intent !== 'buy' && f.eventDate && `${f.duration} days`, f.fulfil === 'pickup' ? 'Atelier pickup' : f.pin && `PIN ${f.pin}`, f.budget && `Up to ${inr(f.budget)}`, f.colour].filter(Boolean) as string[]
  return (
    <Page title={looks.length ? `${plural(looks.length, 'look')} for you` : 'No exact match'} back={{ to: '/find', label: 'Change my answers' }} intro={facts.join(', ')}>
      {!looks.length ? <Empty title="Let’s widen the search" action={<><Btn to="/find?step=2">Change date or delivery</Btn><Btn kind="line" to="/shop">Explore the collection</Btn></>}>{f.eventDate ? 'Nothing fits every answer on that date. Try another size, a different date, or clear your budget and colour.' : 'Nothing fits every answer. Try clearing your budget or colour.'}</Empty>
        : <ul className="space-y-4" data-spot="results">{looks.map((l) => <LookRow key={l.p.id} l={l} both={f.intent !== 'rent' && f.intent !== 'buy'} />)}</ul>}
      {bySize && looks.length > 0 && looks.length < 3 && <Note className="mt-6">Only showing pieces free in size {bySize}. A stylist can suggest a neighbouring size with a small alteration.</Note>}
    </Page>
  )
}
function LookRow({ l, both }: { l: Look; both: boolean }) {
  const d = useD(), f = d.prefs, { p } = l
  const cell = (on: boolean, title: string, price: number, lines: string[], mode: 'rent' | 'buy') => (
    <div className={cx('flex flex-col border p-4', on ? 'border-hair' : 'border-dashed border-hair text-mute')}>
      <p className="text-sm text-mute">{title}</p>
      {on ? <><p className="num text-[1.35rem] font-bold leading-tight">{inr(price)}</p>{lines.map((x) => <p key={x} className="num text-sm text-mute">{x}</p>)}<Btn sm kind={mode === 'rent' ? 'gold' : 'wine'} to={pdp(p, mode)} className="mt-3">{mode === 'rent' ? 'Rent this look' : 'Buy this look'}</Btn></> : <p className="mt-1 text-[0.95rem]">Not available for your answers</p>}
    </div>
  )
  return (
    <li className="card grid grid-cols-[104px_1fr] gap-4 p-3 tab:grid-cols-[150px_1fr_minmax(0,1.35fr)] tab:gap-6 tab:p-4">
      <div className="relative"><A to={pdp(p, l.rent ? 'rent' : 'buy')}><Img src={p.images[0].src} alt={p.images[0].alt} pos={p.images[0].pos} className="aspect-[3/4] w-full" /></A><WishButton p={p} className="absolute right-0 top-0" /></div>
      <div className="self-center"><h2 className="!text-[1.65rem]"><A to={pdp(p, l.rent ? 'rent' : 'buy')} className="hover:text-gold-2">{p.name}</A></h2><p className="mt-1.5 text-[0.95rem] text-mute">{p.line}</p><p className="mt-2 text-sm text-mute">{p.occasions.join(', ')}</p></div>
      <div className={cx('col-span-2 grid gap-3 tab:col-span-1', (both || (l.rent && l.buy)) && 'grid-cols-2')}>
        {(both || l.rent) && cell(!!l.rent, `Rent, ${f.duration} days`, l.rent?.price ?? 0, [`plus ${inr(p.deposit)} refundable deposit`, `${f.eventDate ? 'Free' : 'Sizes'}: ${l.rent?.sizes.join(', ')}`], 'rent')}
        {(both || l.buy) && cell(!!l.buy, p.buyPriceIsDemo ? 'Buy, demo price' : 'Buy', l.buy?.price ?? 0, [`In stock: ${l.buy?.sizes.join(', ')}`, l.buy ? (l.buy.inTime ? `Arrives by ${shortDate(l.buy.eta)}` : `Arrives ${shortDate(l.buy.eta)}, after your event`) : ''], 'buy')}
      </div>
    </li>
  )
}
