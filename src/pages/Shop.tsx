import { useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { useRouter } from '@/lib/router'
import { useAct, useD } from '@/lib/store'
import { useT } from '@/lib/i18n'
import { OCC } from '@/lib/catalog'
import { inr, longDate, plural } from '@/lib/format'
import { searchCatalogue, type Filters } from '@/lib/recommend'
import type { Mode } from '@/lib/types'
import { Btn, Empty, Page, Select, Sheet, Tick, cx } from '@/ui/kit'
import { DurationPicker, Grid } from '@/components/shop'

const WHO = [['Bride', 'Bride'], ['Groom', 'Groom'], ['Wedding Guest', 'Wedding guests'], ['Womenswear', 'All womenswear'], ['Menswear', 'All menswear'], ['Jewellery', 'Jewellery and accessories']]
const RENT_CAPS = [5000, 10000, 15000, 20000], BUY_CAPS = [10000, 30000, 60000, 130000]

export function ShopPage() {
  const d = useD(), t = useT(), r = useRouter(), { mutate } = useAct(), [sheet, setSheet] = useState(false)
  const g = (k: string) => r.q.get(k) ?? ''
  const f: Filters = { mode: g('mode') as Mode | '', occ: g('occ'), who: g('who'), cat: g('cat'), size: g('size'), colour: g('colour'), max: Number(g('max')) || 0, fabric: g('fabric'), free: g('free') === '1', q: g('q'), sort: g('sort') || 'rec' }
  const set = (patch: Record<string, string>) => {
    const q = new URLSearchParams(r.q)
    for (const [k, v] of Object.entries(patch)) if (v) q.set(k, v); else q.delete(k)
    r.go('/shop' + (q.size ? '?' + q : ''), { replace: true, keepScroll: true })
  }
  const setMode = (m: string) => { mutate((x) => { x.prefs.intent = (m as Mode) || null }); set({ mode: m, max: '' }) }
  const items = searchCatalogue(d, f)
  const uniq = (k: 'category' | 'colour' | 'fabric') => [...new Set(d.products.filter((p) => !f.who || p.dept === f.who || (p.audience as string[]).includes(f.who)).map((p) => p[k]))].sort()
  const title = f.q ? `Results for “${f.q}”` : f.occ ? t(f.occ) : f.who ? WHO.find((w) => w[0] === f.who)?.[1] ?? f.who : f.mode === 'rent' ? 'Rent for your date' : f.mode === 'buy' ? 'Buy and keep' : 'All collections'
  const intro = f.mode === 'rent' ? 'Add your event date and we will only promise pieces that are free, with cleaning and preparation days already counted.' : f.mode === 'buy' ? 'Pieces you can buy outright, with live demo stock for each size. No dates and no deposit.' : 'Everything in the house, to rent, to buy, or either.'
  const active = (['occ', 'who', 'cat', 'size', 'colour', 'fabric', 'q'] as const).filter((k) => f[k]).map((k) => [k, k === 'who' ? WHO.find((w) => w[0] === f.who)?.[1] ?? f.who : k === 'size' ? `Size ${f.size}` : f[k]] as [string, string])
  if (f.max) active.push(['max', `Up to ${inr(f.max)}`]); if (f.free) active.push(['free', 'Available only'])
  const sel = (label: string, key: string, value: string, opts: string[] | string[][], any: string) => <Select label={label} value={value} onChange={(e) => set({ [key]: e.target.value })}><option value="">{any}</option>{opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option> })}</Select>
  const caps = f.mode === 'buy' ? BUY_CAPS : RENT_CAPS
  const filters = (
    <div className="space-y-5">
      {sel('Occasion', 'occ', f.occ, OCC, 'Any occasion')}{sel('Collection', 'who', f.who, WHO, 'Everyone')}{sel('Category', 'cat', f.cat, uniq('category'), 'All categories')}
      {sel('Size', 'size', f.size, ['XS', 'S', 'M', 'L', 'XL'], 'Any size')}{sel('Colour', 'colour', f.colour, uniq('colour'), 'Any colour')}{sel('Fabric', 'fabric', f.fabric, uniq('fabric'), 'Any fabric')}
      {sel(f.mode === 'buy' ? 'Budget to buy' : f.mode === 'rent' ? 'Budget to rent' : 'Budget', 'max', f.max ? String(f.max) : '', caps.map((c) => [String(c), `Up to ${inr(c)}`]), 'Any budget')}
      <Tick checked={f.free} onChange={(v) => set({ free: v ? '1' : '' })}>{f.mode === 'buy' ? 'In stock only' : 'Available only'}</Tick>
    </div>
  )
  return (
    <Page title={title} intro={intro}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-hair py-3">
        <div role="radiogroup" aria-label="Rent, buy or both" className="flex w-full gap-2 tab:w-auto">{[['', 'All'], ['rent', 'Rent'], ['buy', 'Buy']].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={f.mode === v} className="chip flex-1 tab:min-w-[92px]" onClick={() => setMode(v)}>{t(l)}</button>)}</div>
        <div className="flex w-full items-center gap-2 tab:w-auto">
          <button type="button" className="chip flex-1 desk:!hidden" onClick={() => setSheet(true)}><SlidersHorizontal size={17} aria-hidden />Filters{active.length > 0 && ` (${active.length})`}</button>
          <label className="flex flex-1 items-center gap-2 text-[0.95rem]"><span className="sr-only tab:not-sr-only">Sort</span><select className="field !min-h-11" value={f.sort} onChange={(e) => set({ sort: e.target.value === 'rec' ? '' : e.target.value })}><option value="rec">Recommended</option><option value="new">New arrivals</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
        </div>
      </div>
      {f.mode !== 'buy' && (
        <div className="card mt-5 grid items-end gap-4 p-4 tab:grid-cols-[210px_1fr] tab:p-5" data-spot="dates">
          <div><label htmlFor="shop-date" className="mb-1.5 block text-[0.925rem] font-semibold">{t('Event date')} <span className="font-normal opacity-70">(optional)</span></label><input id="shop-date" type="date" className="field" min={d.clock} value={d.prefs.eventDate} onChange={(e) => { const v = e.target.value; mutate((x) => { x.prefs.eventDate = v }) }} /></div>
          <DurationPicker value={d.prefs.duration} onChange={(n) => mutate((x) => { x.prefs.duration = n })} />
        </div>
      )}
      {active.length > 0 && <ul className="mt-5 flex flex-wrap gap-2">{active.map(([k, l]) => <li key={k}><button type="button" className="chip !min-h-10 text-sm" onClick={() => set({ [k]: '' })} aria-label={`Remove filter ${l}`}>{l}<X size={14} aria-hidden /></button></li>)}<li><button type="button" className="lnk min-h-10 px-2 text-sm" onClick={() => r.go(f.mode ? `/shop?mode=${f.mode}` : '/shop', { replace: true, keepScroll: true })}>Clear all</button></li></ul>}
      <div className="mt-7 grid gap-10 desk:grid-cols-[220px_1fr]">
        <aside aria-label="Filters" className="hidden desk:block">{filters}</aside>
        <div>
          <p className="mb-5 text-[0.95rem] text-mute" aria-live="polite">{plural(items.length, 'piece')}{f.mode !== 'buy' && d.prefs.eventDate && `, checked for ${longDate(d.prefs.eventDate)}`}</p>
          {items.length ? <Grid items={items} mode={f.mode || null} /> : <Empty title="Nothing matches yet" action={<><Btn onClick={() => r.go(f.mode ? `/shop?mode=${f.mode}` : '/shop', { replace: true })}>Clear filters</Btn><Btn kind="line" to="/find">Find My Look</Btn></>}>Remove a filter, widen your budget or try another date.</Empty>}
        </div>
      </div>
      {sheet && <Sheet title="Filters" side onClose={() => setSheet(false)} foot={<Btn full onClick={() => setSheet(false)}>Show {plural(items.length, 'piece')}</Btn>}>{filters}</Sheet>}
      <p className={cx('mt-12 text-sm text-mute', f.mode === 'rent' && 'hidden')}>Purchase prices are demo prices until the business confirms them.</p>
    </Page>
  )
}
