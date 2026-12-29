import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Heart, Home, MessageCircle, Menu, Package, Search, ShoppingBag, SlidersHorizontal, User, KeyRound, Tag as TagIcon } from 'lucide-react'
import { A, useRouter, useStage } from '@/lib/router'
import { useAct, useD } from '@/lib/store'
import { LANGS, useT } from '@/lib/i18n'
import { BRAND } from '@/lib/brand'
import { addDays, longDate } from '@/lib/format'
import { Btn, Img, Sheet, Toaster, cx } from '@/ui/kit'
import { Concierge, useConcierge } from './Concierge'
import { RENTAL_LABEL, PURCHASE_LABEL, advancePurchase, advanceRental, rentalFlow, purchaseFlow } from '@/lib/engine'

const NAV = [
  { to: '/shop?mode=rent', label: 'Rent' }, { to: '/shop?mode=buy', label: 'Buy' }, { to: '/occasions', label: 'Occasions' }, { to: '/shop', label: 'All collections' }, { to: '/find', label: 'Find My Look' }, { to: '/fitting', label: 'Fitting and styling' }, { to: '/b2b', label: 'B2B partners' },
]
export const Logo = ({ className }: { className?: string }) => <img src="images/logo-light.png" alt="AmazeCloset" width={1024} height={341} className={cx('h-auto w-[148px] desk:w-[178px]', className)} />

function SearchBox({ onDone, id }: { onDone?: () => void; id: string }) {
  const { go } = useRouter(), [v, set] = useState('')
  return (
    <form role="search" className="flex w-full items-center gap-2 border-b border-line" onSubmit={(e) => { e.preventDefault(); go('/shop' + (v.trim() ? `?q=${encodeURIComponent(v.trim())}` : '')); onDone?.() }}>
      <Search size={18} className="text-mute" aria-hidden /><label htmlFor={id} className="sr-only">Search the collection</label>
      <input id={id} type="search" value={v} onChange={(e) => set(e.target.value)} placeholder="Search lehenga, velvet, sangeet" className="min-h-11 w-full bg-transparent text-base outline-none placeholder:text-[#94877a]" />
    </form>
  )
}
const Count = ({ n }: { n: number }) => (n ? <span className="num absolute -right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[0.72rem] font-bold leading-none text-[#1a1410]" aria-hidden>{n}</span> : null)

function Header() {
  const d = useD(), t = useT(), r = useRouter(), { mutate } = useAct(), [menu, setMenu] = useState(false)
  const here = (to: string) => r.full === to || (to.length > 1 && !to.includes('?') && to !== '/shop' && r.path.startsWith(to))
  const icon = 'relative grid size-11 place-items-center hover:text-gold-2'
  return (
    <header className="sticky top-0 z-30 border-b border-hair bg-ink/95 backdrop-blur-sm">
      <div className="wrap grid h-[66px] grid-cols-[1fr_auto_1fr] items-center gap-3 desk:h-[84px]">
        <div className="flex items-center gap-4">
          <button type="button" className={cx(icon, '-ml-2 desk:hidden')} aria-label="Open menu" onClick={() => setMenu(true)}><Menu size={22} /></button>
          <div className="hidden w-full max-w-[290px] desk:block"><SearchBox id="search-top" /></div>
        </div>
        <A to="/" aria-label="AmazeCloset home"><Logo /></A>
        <div className="flex items-center justify-end">
          <A to="/account" aria-label={t('Account')} className={cx(icon, 'hidden tab:grid')}><User size={21} /></A>
          <A to="/wishlist" aria-label={`${t('Wishlist')}, ${d.wishlist.length} saved`} className={icon}><Heart size={21} /><Count n={d.wishlist.length} /></A>
          <A to="/bag" aria-label={`${t('Your bag')}, ${d.cart.length} items`} className={cx(icon, '-mr-2 tab:mr-0')}><ShoppingBag size={21} /><Count n={d.cart.length} /></A>
          <Btn to="/book-fitting" kind="line" sm className="ml-3 !hidden desk:!inline-flex">{t('Book a fitting')}</Btn>
        </div>
      </div>
      <nav aria-label="Main" className="hidden border-t border-hair desk:block">
        <ul className="wrap flex h-[50px] items-center justify-center gap-[clamp(1.1rem,2.6cqw,2.6rem)] whitespace-nowrap text-[0.95rem]">
          {NAV.map((n) => <li key={n.to}><A to={n.to} aria-current={here(n.to) ? 'page' : undefined} className={cx('inline-flex h-[50px] items-center border-b-2 hover:text-gold-2', here(n.to) ? 'border-gold text-gold-2' : 'border-transparent')}>{t(n.label)}</A></li>)}
        </ul>
      </nav>
      {menu && (
        <Sheet title={t('Menu')} side onClose={() => setMenu(false)}>
          <SearchBox id="search-menu" onDone={() => setMenu(false)} />
          <ul className="mt-4">
            {[...NAV, { to: '/orders', label: 'My orders' }, { to: '/rentals', label: 'My rentals' }, { to: '/account', label: 'Account' }, { to: '/support', label: 'Support' }].map((n) => <li key={n.to} className="border-b border-hair"><A to={n.to} onClick={() => setMenu(false)} className="serif flex min-h-[54px] items-center text-[1.5rem]">{t(n.label)}</A></li>)}
          </ul>
          <div className="mt-6 flex gap-2" role="radiogroup" aria-label="Language">{LANGS.map((l) => <button key={l.id} type="button" role="radio" aria-checked={d.lang === l.id} className="chip flex-1" onClick={() => mutate((x) => { x.lang = l.id })}>{l.label}</button>)}</div>
        </Sheet>
      )}
    </header>
  )
}

function Footer() {
  const d = useD(), t = useT(), { mutate } = useAct()
  const col = (title: string, links: [string, string][]) => <div><h3 className="!text-[1.35rem]">{title}</h3><ul className="mt-3">{links.map(([to, l]) => <li key={to + l}><A to={to} className="inline-flex min-h-9 items-center text-mute hover:text-ivory">{t(l)}</A></li>)}</ul></div>
  return (
    <footer className="mt-auto border-t border-hair bg-night pb-28 pt-14 desk:pb-14">
      <div className="wrap grid gap-10 tab:grid-cols-2 desk:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="max-w-sm"><Logo /><p className="mt-4 text-mute">Designer wedding and occasion wear to rent for the day or keep for good, with fitting and care from one atelier.</p>
          <label className="mt-5 flex items-center gap-3 text-[0.95rem]">Language<select className="field !min-h-11 !w-auto" value={d.lang} onChange={(e) => mutate((x) => { x.lang = e.target.value as typeof x.lang })}>{LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></label>
        </div>
        {col('Shop', [['/shop?mode=rent', 'Rent an Outfit'], ['/shop?mode=buy', 'Buy an Outfit'], ['/find', 'Find My Look'], ['/occasions', 'Shop by occasion']])}
        {col('Help', [['/orders', 'My orders'], ['/rentals', 'My rentals'], ['/fitting', 'Size guide'], ['/policies', 'Rental and purchase policies'], ['/support', 'Support']])}
        <div><h3 className="!text-[1.35rem]">Concierge</h3><ul className="mt-3 space-y-1.5 text-mute"><li>{BRAND.phone} <span className="text-sm">({BRAND.phoneNote})</span></li><li>{BRAND.email}</li>{d.config.ateliers.map((a) => <li key={a.id}>{a.name}, {a.area.split(',')[0]}</li>)}<li><A to="/b2b" className="lnk">B2B partner portal</A></li></ul></div>
      </div>
      <p className="wrap mt-10 text-sm text-mute">{BRAND.legal}</p>
    </footer>
  )
}

function TabBar() {
  const d = useD(), t = useT(), r = useRouter()
  const items = [{ to: '/', label: 'Home', I: Home }, { to: '/shop?mode=rent', label: 'Rent', I: KeyRound }, { to: '/shop?mode=buy', label: 'Buy', I: TagIcon }, { to: '/bag', label: 'Bag', I: ShoppingBag, n: d.cart.length }, { to: '/orders', label: 'Orders', I: Package }]
  return (
    <nav aria-label="Quick" className="sticky bottom-0 z-30 border-t border-hair bg-night/97 desk:hidden">
      <ul className="grid grid-cols-5">{items.map(({ to, label, I, n }) => { const on = to === '/' ? r.path === '/' : r.full === to || (to === '/orders' && /^\/(orders|order|rentals|rental)/.test(r.path)); return <li key={to}><A to={to} aria-current={on ? 'page' : undefined} className={cx('relative flex h-[62px] flex-col items-center justify-center gap-1 text-[0.8125rem]', on ? 'text-gold-2' : 'text-mute')}><span className="relative"><I size={20} aria-hidden />{!!n && <span className="num absolute -right-2.5 -top-2 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-gold px-1 text-[0.7rem] font-bold leading-none text-[#1a1410]">{n}</span>}</span>{t(label)}</A></li> })}</ul>
    </nav>
  )
}

/** Presenter tools for the manual run. Deliberately outside the shop's own navigation. */
function DemoDock() {
  const d = useD(), { mutate, say, reset } = useAct(), { overlay } = useStage(), r = useRouter(), [open, set] = useState(false), [sure, setSure] = useState(false)
  if (!overlay) return null
  const mine = d.orders.filter((o) => o.owner === 'session')
  const step = (f: () => string | null) => { const e = f(); if (e) say(e, 'bad') }
  return (
    <>
      {createPortal(<button type="button" onClick={() => set(true)} aria-label="Demo tools" title="Demo tools" className="pointer-events-auto absolute bottom-[74px] left-2 z-[5] inline-flex size-11 items-center justify-center gap-2 border border-dashed border-gold bg-night/95 text-sm font-semibold text-gold-2 hover:bg-cocoa desk:bottom-4 desk:left-4 wide:w-auto wide:px-3"><SlidersHorizontal size={17} aria-hidden /><span className="hidden wide:inline">Demo</span></button>, overlay)}
      {open && (
        <Sheet title="Demo tools" side onClose={() => { set(false); setSure(false) }} foot={<p className="text-sm text-mute">These controls belong to the demonstration and would not appear on the real website.</p>}>
          <div className="grid grid-cols-2 gap-3"><a href="#/present" className="btn btn-gold btn-sm">Presentation</a><a href="#/admin" className="btn btn-line btn-sm">Admin panel</a></div>
          <h3 className="mt-7">Demo clock</h3>
          <p className="mt-1 text-mute">Today is <strong className="text-ivory">{longDate(d.clock)}</strong>.</p>
          <div className="mt-3 flex flex-wrap gap-2">{[1, 3, 7].map((n) => <button key={n} type="button" className="chip" onClick={() => mutate((x) => { x.clock = addDays(x.clock, n); x.clockLive = false })}>+{n} {n === 1 ? 'day' : 'days'}</button>)}</div>
          <h3 className="mt-7">Move an order forward</h3>
          {!mine.length && <p className="mt-1 text-mute">Orders you place will appear here, so you can play the atelier’s side.</p>}
          <ul className="mt-3 space-y-3">
            {mine.flatMap((o) => [
              ...o.rentals.map((x) => ({ ref: x.ref, to: `/rental/${x.ref}`, name: x.line.name, now: x.customFit === 'pending' ? 'Custom fit awaiting approval' : RENTAL_LABEL[x.stage], end: rentalFlow(x).at(-1) === x.stage, go: () => mutate((y) => advanceRental(y, x.ref)) })),
              ...(o.purchase ? [{ ref: o.purchase.ref, to: `/order/${o.purchase.ref}`, name: o.purchase.lines.map((l) => l.name).join(', '), now: PURCHASE_LABEL[o.purchase.stage], end: purchaseFlow(o.purchase).at(-1) === o.purchase.stage, go: () => mutate((y) => advancePurchase(y, o.purchase!.ref)) }] : []),
            ]).map((x) => <li key={x.ref} className="card p-4"><p className="font-semibold">{x.ref}</p><p className="text-sm text-mute">{x.name}</p><p className="mt-1 text-sm">Now: {x.now}</p><div className="mt-3 flex gap-2"><button type="button" disabled={x.end} className="chip" onClick={() => step(x.go)}>Next status</button><button type="button" className="chip" onClick={() => { r.go(x.to); set(false) }}>Open</button></div></li>)}
          </ul>
          <h3 className="mt-7">Start again</h3>
          <button type="button" className={cx('btn btn-sm mt-3', sure ? 'btn-wine' : 'btn-line')} onClick={() => { if (!sure) return setSure(true); reset(); setSure(false); set(false); r.go('/'); say('Demo data restored to the original samples.') }}>{sure ? 'Yes, reset everything' : 'Reset all demo data'}</button>
        </Sheet>
      )}
    </>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const { frame, overlay } = useStage(), chat = useConcierge(), r = useRouter()
  const bare = /^\/(checkout|pay|reserve)/.test(r.path)
  return (
    <div className="flex min-h-[var(--sh)] flex-col">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-gold focus:px-4 focus:py-3 focus:text-black">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <Footer />
      <TabBar />
      <Toaster />
      {overlay && !bare && createPortal(<button type="button" onClick={() => chat.open('')} aria-label="Open the concierge chat" title="Concierge" className={cx('pointer-events-auto absolute bottom-[74px] right-2 z-[5] h-12 min-w-12 items-center justify-center gap-2 bg-wine px-3 text-[0.95rem] font-semibold text-ivory shadow-xl hover:bg-wine-2 desk:bottom-4 desk:right-4', r.path === '/' ? 'hidden tab:inline-flex' : 'inline-flex')}><MessageCircle size={20} aria-hidden />{r.path === '/' && <span className="hidden desk:inline">Concierge</span>}</button>, overlay)}
      <Concierge />
      {!frame && <DemoDock />}
    </div>
  )
}
export const Banner = ({ src, alt, pos }: { src: string; alt: string; pos?: string }) => <Img src={src} alt={alt} pos={pos} className="aspect-[4/3] w-full tab:aspect-[21/9]" />
