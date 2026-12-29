import { useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { A, useRouter } from '@/lib/router'
import { useAct, useD } from '@/lib/store'
import { useT } from '@/lib/i18n'
import { OCCASIONS } from '@/lib/catalog'
import { inr } from '@/lib/format'
import { product } from '@/lib/engine'
import type { Mode } from '@/lib/types'
import { Btn, Img, Note, cx } from '@/ui/kit'
import { RentalTimeline, pdp } from '@/components/shop'
import { useConcierge } from '@/components/Concierge'

const GROUPS = [
  { label: 'Bridal', to: '/shop?who=Bride', img: 'images/zohra-front.webp', note: 'Lehengas, gowns and temple jewellery', pos: '50% 18%' },
  { label: 'Groom', to: '/shop?who=Groom', img: 'images/raghav-front.webp', note: 'Sherwanis, jodhpuris and tuxedos', pos: '50% 12%' },
  { label: 'Womenswear', to: '/shop?who=Womenswear', img: 'images/meher-front.webp', note: 'Anarkalis, sarees and cocktail drapes', pos: '50% 18%' },
  { label: 'Menswear', to: '/shop?who=Menswear', img: 'images/devraj-front.webp', note: 'Velvet, raw silk and kurta sets', pos: '50% 12%' },
  { label: 'Wedding guests', to: '/shop?who=Wedding Guest', img: 'images/noor-front.webp', note: 'Easy to wear and easy to dance in', pos: '50% 15%' },
]
export function useIntent() {
  const { mutate } = useAct(), { go } = useRouter()
  return (m: Mode) => { mutate((d) => { d.prefs.intent = m }); go(`/shop?mode=${m}`) }
}

export function HomePage() {
  const d = useD(), t = useT(), start = useIntent(), chat = useConcierge(), [g, setG] = useState(0)
  const minRent = Math.min(...d.products.filter((p) => p.commerce !== 'buy' && p.dept !== 'Jewellery').map((p) => p.rent[3])), minBuy = Math.min(...d.products.filter((p) => p.commerce !== 'rent' && p.dept !== 'Jewellery').map((p) => p.buyPrice))
  const zohra = product(d, 'zohra')
  return (
    <>
      <section className="relative isolate overflow-hidden" data-spot="hero">
        <picture>
          <img src="images/hero-wide.webp" alt="Bride in a burgundy velvet lehenga standing in a lamplit palace colonnade" fetchPriority="high" className="drift absolute inset-0 -z-10 hidden size-full object-cover object-[78%_30%] tab:block" />
          <img src="images/zohra-front.webp" alt="Bride in a burgundy velvet lehenga beside a carved sandstone pillar" fetchPriority="high" className="drift absolute inset-0 -z-10 size-full object-cover object-[60%_12%] tab:hidden" />
        </picture>
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#14110f_8%,rgb(20_17_15/0.84)_36%,rgb(20_17_15/0.34)_60%,transparent_78%)] tab:bg-[linear-gradient(to_right,rgb(20_17_15/0.86)_12%,rgb(20_17_15/0.45)_46%,transparent_70%)]" />
        <div className="wrap flex min-h-[calc(var(--sh)-66px-62px)] flex-col justify-end pb-[72px] pt-[46cqw] tab:justify-center tab:py-16 desk:min-h-[min(calc(var(--sh)-134px),800px)]">
          <h1 lang={d.lang} className="max-w-[11ch]">{t('Every occasion deserves a masterpiece.')}</h1>
          <p className="mt-5 max-w-[46ch] text-[1.08rem] text-ivory/90">{t('Rent a designer outfit for your date, or buy one to keep. Fittings, delivery and garment care are looked after for you.')}</p>
          <div className="mt-7 grid grid-cols-2 gap-3 tab:flex tab:flex-wrap">
            <Btn onClick={() => start('rent')}>{t('Rent an Outfit')}</Btn><Btn kind="wine" onClick={() => start('buy')}>{t('Buy an Outfit')}</Btn><Btn kind="line" to="/find" className="col-span-2 bg-ink/40">{t('Find My Look')}</Btn>
          </div>
        </div>
      </section>

      {d.cart.length > 0 && <div className="wrap pt-8"><Note className="flex flex-wrap items-center justify-between gap-3"><span>You left {d.cart.length === 1 ? product(d, d.cart[0].productId).name : `${d.cart.length} pieces`} in your bag. Your dates and sizes are saved.</span><A to="/bag" className="lnk font-semibold">Continue where you left off</A></Note></div>}

      <section className="wrap py-16 desk:py-24" aria-labelledby="ways" data-spot="ways">
        <div className="grid gap-x-12 gap-y-3 desk:grid-cols-[1.1fr_1fr] desk:items-end"><h2 id="ways">{t('Rent it for the day, or keep it for good')}</h2><p className="max-w-[52ch] text-mute desk:pb-1">Many pieces can be rented or bought. You choose on the product page, and you can change your mind there as well.</p></div>
        <div className="mt-9 grid gap-5 tab:grid-cols-2">
          {([['rent', 'images/alisha-front.webp', '50% 14%', 'Rent', `From ${inr(minRent)} for 3 days`, ['Choose your event date and we show what is free', 'A refundable deposit, listed apart from the rental charge', 'Wear it, hand it back; cleaning is on us'], 'Rent an Outfit'],
            ['buy', 'images/tara-front.webp', '50% 14%', 'Buy', `From ${inr(minBuy)}, demo price`, ['Yours to keep, with no dates and no deposit', 'Tailoring before dispatch if you want it', `Eligible returns and exchanges for ${d.config.returnDays} days`], 'Buy an Outfit']] as const).map(([m, src, pos, title, from, pts, cta]) => (
            <div key={m} className="card grid grid-cols-[38%_1fr] desk:grid-cols-[44%_1fr]">
              <Img src={src} alt="" pos={pos} className="h-full min-h-[330px] w-full" />
              <div className="flex flex-col p-5 desk:p-8"><h3 className="!text-[clamp(1.9rem,3cqw,2.6rem)]">{t(title)}</h3><p className="num mt-1 font-semibold text-gold-2">{from}</p><ul className="mb-6 mt-4 space-y-2.5 text-[0.95rem] text-ivory/85">{pts.map((x) => <li key={x} className="border-t border-hair pt-2.5">{x}</li>)}</ul><Btn kind={m === 'rent' ? 'gold' : 'wine'} className="mt-auto" onClick={() => start(m)}>{t(cta)}</Btn></div>
            </div>
          ))}
        </div>
        <ul className="mt-6 grid grid-cols-2 border-y border-hair desk:grid-cols-4">
          {([['Explore all collections', '/shop'], ['Book a fitting', '/book-fitting'], ['Talk to a stylist', ''], ['B2B partnerships', '/b2b']] as const).map(([l, to], i) => {
            const c = cx('flex min-h-[62px] w-full items-center justify-between gap-2 px-3 text-left font-semibold hover:bg-cocoa hover:text-gold-2 desk:px-5', i % 2 === 1 && 'border-l border-hair', i > 1 && 'border-t border-hair desk:border-t-0', i === 2 && 'desk:border-l')
            const inner = <>{t(l)}<ArrowRight size={17} aria-hidden className="flex-none text-gold" /></>
            return <li key={l}>{to ? <A to={to} className={c}>{inner}</A> : <button type="button" onClick={() => chat.open('')} className={c}>{inner}</button>}</li>
          })}
        </ul>
      </section>

      <Occasions />
      <Rail />

      <section className="wrap py-16 desk:py-24" aria-labelledby="who">
        <div className="grid gap-10 desk:grid-cols-[1fr_minmax(0,460px)] desk:gap-20">
          <div><h2 id="who">{t('Shop by who it is for')}</h2>
            <ul className="mt-7">{GROUPS.map((x, i) => <li key={x.label} className="border-t border-hair last:border-b"><A to={x.to} onMouseEnter={() => setG(i)} onFocus={() => setG(i)} className="group flex items-center gap-5 py-3 desk:py-5"><Img src={x.img} alt="" pos={x.pos} className="aspect-square w-[68px] desk:hidden" /><span className="flex-1"><span className={cx('serif block text-[clamp(1.75rem,3.6cqw,3.1rem)] leading-[1.05] transition-colors group-hover:text-gold-2', i === g && 'desk:text-gold-2')}>{t(x.label)}</span><span className="text-[0.95rem] text-mute">{x.note}</span></span><ArrowRight aria-hidden className="text-gold" /></A></li>)}</ul>
          </div>
          <Img key={g} src={GROUPS[g].img} alt="" pos={GROUPS[g].pos} className="fade hidden aspect-[3/4] w-full desk:block" />
        </div>
      </section>

      <section className="paper" aria-labelledby="how" data-spot="deposit-story">
        <div className="wrap grid gap-10 py-16 desk:grid-cols-[1fr_1.15fr] desk:items-center desk:gap-20 desk:py-24">
          <div><h2 id="how">What a rental costs, and what comes back</h2><p className="mt-4 max-w-[52ch] text-paper-mute">Here is the Zohra lehenga in size M for a wedding on 9 January 2027. The deposit is never part of the price. It is returned after the garment is inspected, less any late fee or documented repair.</p><div className="mt-7 flex flex-wrap gap-3"><Btn kind="wine" to={pdp(zohra, 'rent')}>See the Zohra lehenga</Btn><Btn kind="line" to="/policies">Read the policies</Btn></div></div>
          <div className="border border-paper-line bg-[#fffdf9] p-5 tab:p-9">
            <RentalTimeline eventDate="2027-01-09" duration={3} paper />
            <dl className="num mt-8 space-y-3 text-[1.05rem]"><div className="flex justify-between"><dt>Rental charge, 3 days</dt><dd>{inr(zohra.rent[3])}</dd></div><div className="flex justify-between"><dt>Refundable deposit</dt><dd>{inr(zohra.deposit)}</dd></div><div className="flex justify-between border-t border-paper-line pt-3 font-bold"><dt>You pay today</dt><dd>{inr(zohra.rent[3] + zohra.deposit)}</dd></div><div className="flex justify-between bg-wine px-3 py-2.5 font-bold text-ivory"><dt>Back to you after a clear inspection</dt><dd>{inr(zohra.deposit)}</dd></div></dl>
          </div>
        </div>
      </section>

      <section className="grid desk:grid-cols-2">
        <Img src="images/atelier-fitting.webp" alt="A tailor pinning a burgundy velvet lehenga on a client in the atelier" className="h-full max-h-[620px] min-h-[300px] w-full" />
        <div className="flex flex-col justify-center px-[clamp(1.15rem,4cqw,3rem)] py-14 desk:py-20 desk:pl-16"><h2>Fitted by hand, not guessed online</h2><p className="mt-4 max-w-[50ch] text-mute">Take a standard size, ask for small reversible alterations, or sit with a tailor at the atelier or on a video call. A fitting is always optional and never blocks a booking.</p><div className="mt-7 flex flex-wrap gap-3"><Btn to="/book-fitting">{t('Book a fitting')}</Btn><Btn kind="line" to="/fitting">See all fitting options</Btn></div></div>
      </section>
      <section className="grid bg-wine desk:grid-cols-2">
        <Img src="images/entourage.webp" alt="Wedding guests in coordinated lehengas and bandhgalas on palace steps" pos="50% 40%" className="h-full max-h-[620px] min-h-[300px] w-full desk:order-2" />
        <div className="flex flex-col justify-center px-[clamp(1.15rem,4cqw,3rem)] py-14 desk:items-end desk:py-20 desk:pr-16"><div className="max-w-[560px]"><h2>Dressing an entourage, a shoot or a stage?</h2><p className="mt-4 max-w-[50ch] text-ivory/85">Planners, photographers, studios and production houses can combine rentals and purchases in one quotation, with fittings and returns coordinated for the whole group.</p><Btn to="/b2b" className="mt-7">{t('B2B partnerships')}</Btn></div></div>
      </section>
      <p className="wrap py-10 text-center text-mute">Prices marked as demo are illustrations until the business confirms them.</p>
    </>
  )
}

function useScroller() {
  const ref = useRef<HTMLUListElement>(null)
  const by = (n: number) => ref.current?.scrollBy({ left: n * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  const nav = <div className="hidden gap-1 tab:flex"><button type="button" aria-label="Scroll left" onClick={() => by(-1)} className="grid size-12 place-items-center border border-hair hover:border-gold"><ChevronLeft /></button><button type="button" aria-label="Scroll right" onClick={() => by(1)} className="grid size-12 place-items-center border border-hair hover:border-gold"><ChevronRight /></button></div>
  return { ref, nav }
}
function Occasions() {
  const t = useT(), { ref, nav } = useScroller()
  return (
    <section aria-labelledby="occ" data-spot="occasions">
      <div className="wrap flex items-end justify-between"><h2 id="occ">{t('Shop by occasion')}</h2>{nav}</div>
      <ul ref={ref} tabIndex={0} aria-label="Occasions" className="scroller mt-8 gap-3 edge">
        {OCCASIONS.map((o) => <li key={o.name} className="w-[62cqw] max-w-[290px]"><A to={`/shop?occ=${encodeURIComponent(o.name)}`} className="group relative block overflow-hidden"><Img src={o.image} alt="" pos={o.pos} className="aspect-[3/4.3] w-full transition-transform duration-700 group-hover:scale-[1.03]" /><span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(13_11_9/0.9),transparent_52%)]" /><span className="absolute inset-x-0 bottom-0 p-4"><span className="serif block text-[1.85rem] leading-[1.05]">{t(o.name)}</span><span className="text-[0.925rem] text-ivory/80">{o.note}</span></span></A></li>)}
      </ul>
    </section>
  )
}
/** The atelier rail: new pieces hung on brass, carried over from the approved AmazeCloset design. */
function Rail() {
  const d = useD(), { ref, nav } = useScroller()
  return (
    <section className="mt-20 overflow-hidden bg-night py-16 desk:mt-28 desk:py-24" aria-labelledby="rail">
      <div className="wrap flex items-end justify-between gap-6"><div><h2 id="rail">New on the rail</h2><p className="mt-2 max-w-[48ch] text-mute">Steamed, inspected and ready for your date.</p></div>{nav}</div>
      <div className="relative mt-10">
        <span aria-hidden className="absolute inset-x-0 top-[7px] h-[7px] bg-[linear-gradient(#e6cd9f,#a57f47_55%,#6f522b)]" />
        <ul ref={ref} tabIndex={0} aria-label="New pieces" className="scroller gap-5 edge pb-2">
          {d.products.filter((p) => p.isNew).map((p) => (
            <li key={p.id} className="w-[58cqw] max-w-[264px]">
              <A to={pdp(p)} className="group block origin-top transition-transform duration-500 hover:rotate-[0.7deg]">
                <svg viewBox="0 0 120 62" className="mx-auto block w-[120px]" aria-hidden><path d="M60 34V22c0-4 7-5 7-11A7 7 0 0 0 53 9" fill="none" stroke="#d8b67e" strokeWidth="2.4" strokeLinecap="round" /><path d="M60 33 8 58c-3 2-2 4 1 4h102c3 0 4-2 1-4Z" fill="#5a3a26" /><path d="M60 33 8 58" stroke="#8a5f40" strokeWidth="1.5" /></svg>
                <Img src={p.images[0].src} alt={p.images[0].alt} pos={p.images[0].pos} className="-mt-px aspect-[3/4] w-full" />
                <span className="serif mt-3 block text-[1.3rem] leading-tight group-hover:text-gold-2">{p.name}</span>
                <span className="num mt-1 block text-[0.95rem] text-mute">{p.commerce !== 'buy' ? `Rent ${inr(p.rent[3])}` : ''}{p.commerce === 'both' ? ' or ' : ''}{p.commerce !== 'rent' ? `buy ${inr(p.buyPrice)}` : ''}</span>
              </A>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
export function OccasionsPage() {
  const t = useT()
  return (
    <div className="wrap pb-20 pt-10"><h1 className="!text-[clamp(2.3rem,4.6cqw,3.9rem)]">{t('Shop by occasion')}</h1>
      <ul className="mt-9 grid grid-cols-2 gap-3 tab:grid-cols-3 tab:gap-5 desk:grid-cols-5">{OCCASIONS.map((o) => <li key={o.name}><A to={`/shop?occ=${encodeURIComponent(o.name)}`} className="group block"><Img src={o.image} alt="" pos={o.pos} className="aspect-[3/4] w-full" /><span className="serif mt-3 block text-[1.55rem] leading-tight group-hover:text-gold-2">{t(o.name)}</span><span className="text-[0.95rem] text-mute">{o.note}</span></A></li>)}</ul>
    </div>
  )
}
