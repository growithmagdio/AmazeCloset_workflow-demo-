import type { DemoData, Mode, Product, Size } from './types'
import { buyCheck, buySizes, canBuy, canRent, freeSizes, product, purchaseEta, rentPrice, standardFit, zoneFor } from './engine'

export interface Filters { mode: Mode | ''; occ: string; who: string; cat: string; size: string; colour: string; max: number; fabric: string; free: boolean; q: string; sort: string }
export const inGroup = (p: Product, who: string) => !who || who === p.dept || (p.audience as string[]).includes(who) || (who === 'Outfits' && p.dept !== 'Jewellery')

export function searchCatalogue(d: DemoData, f: Filters): Product[] {
  const { eventDate, duration } = d.prefs, q = f.q.toLowerCase()
  const price = (p: Product) => (f.mode === 'buy' ? p.buyPrice : f.mode === 'rent' ? rentPrice(p, duration) : canRent(p) ? rentPrice(p, duration) : p.buyPrice)
  const list = d.products.filter((p) => {
    if (f.mode === 'rent' && !canRent(p)) return false
    if (f.mode === 'buy' && !canBuy(p)) return false
    if (f.occ && !p.occasions.includes(f.occ)) return false
    if (!inGroup(p, f.who)) return false
    if (f.cat && p.category !== f.cat) return false
    if (f.size && !p.sizes.includes(f.size as Size)) return false
    if (f.colour && p.colour !== f.colour) return false
    if (f.fabric && p.fabric !== f.fabric) return false
    if (f.max && price(p) > f.max) return false
    if (f.free) {
      const rentOk = f.mode !== 'buy' && canRent(p) && (!eventDate || freeSizes(d, p, eventDate, duration).some((s) => !f.size || s === f.size))
      const buyOk = f.mode !== 'rent' && canBuy(p) && buySizes(d, p).some((s) => !f.size || s === f.size)
      if (!rentOk && !buyOk) return false
    }
    if (q && !`${p.name} ${p.category} ${p.fabric} ${p.colour} ${p.occasions.join(' ')} ${p.audience.join(' ')} ${p.dept} ${p.material}`.toLowerCase().includes(q)) return false
    return true
  })
  const intent = f.mode || (d.prefs.intent === 'rent' || d.prefs.intent === 'buy' ? d.prefs.intent : '')
  const score = (p: Product) => p.rank + (intent === 'rent' && !canRent(p) ? 40 : 0) + (intent === 'buy' && !canBuy(p) ? 40 : 0) - (d.prefs.occasion && p.occasions.includes(d.prefs.occasion) ? 8 : 0)
  return list.sort((a, b) => f.sort === 'new' ? Number(b.isNew) - Number(a.isNew) || a.rank - b.rank : f.sort === 'low' ? price(a) - price(b) : f.sort === 'high' ? price(b) - price(a) : score(a) - score(b))
}

export interface Look { p: Product; rent: { price: number; sizes: Size[] } | null; buy: { price: number; sizes: Size[]; eta: string; inTime: boolean } | null }
/** Find My Look: plain catalogue rules, so the same answers always give the same looks. */
export function findLooks(d: DemoData): Look[] {
  const f = d.prefs, zone = f.pin.length === 6 ? zoneFor(d, f.pin) : null, pinKnown = f.pin.length === 6
  const wantRent = f.intent !== 'buy', wantBuy = f.intent !== 'rent'
  return d.products.filter((p) => p.dept !== 'Jewellery')
    .filter((p) => !f.occasion || p.occasions.includes(f.occasion))
    .filter((p) => !f.audience || f.audience === 'Other' || (p.audience as string[]).includes(f.audience))
    .filter((p) => !f.colour || p.colour === f.colour)
    .map((p): Look => {
      const okSize = (s: Size[]) => (f.size ? s.filter((x) => x === f.size) : s)
      let rent: Look['rent'] = null, buy: Look['buy'] = null
      if (wantRent && canRent(p) && (f.fulfil === 'pickup' || !pinKnown || zone?.rent)) {
        const sizes = okSize(f.eventDate ? freeSizes(d, p, f.eventDate, f.duration) : p.sizes), price = rentPrice(p, f.duration)
        if (sizes.length && (!f.budget || price <= f.budget)) rent = { price, sizes }
      }
      if (wantBuy && canBuy(p) && (f.fulfil === 'pickup' || !pinKnown || zone?.buy)) {
        const sizes = okSize(buySizes(d, p)), eta = purchaseEta(d, f.pin, [standardFit()])
        if (sizes.length && (!f.budget || p.buyPrice <= f.budget)) buy = { price: p.buyPrice, sizes, eta, inTime: !f.eventDate || eta < f.eventDate }
      }
      return { p, rent, buy }
    })
    .filter((x) => x.rent || x.buy)
    .sort((a, b) => a.p.rank - b.p.rank)
}
/** Jewellery and accessories that share an occasion, for "Complete the look". */
export const complements = (d: DemoData, p: Product) =>
  (p.dept === 'Jewellery' ? d.products.filter((x) => x.dept !== 'Jewellery') : p.dept === 'Menswear' ? d.products.filter((x) => x.dept === 'Menswear') : d.products.filter((x) => x.dept === 'Jewellery'))
    .filter((x) => x.id !== p.id && x.occasions.some((o) => p.occasions.includes(o))).slice(0, 4)
export const related = (d: DemoData, p: Product) => d.products.filter((x) => x.id !== p.id && x.dept === p.dept).sort((a, b) => b.occasions.filter((o) => p.occasions.includes(o)).length - a.occasions.filter((o) => p.occasions.includes(o)).length || a.rank - b.rank).slice(0, 4)
export const stockLeft = (d: DemoData, pid: string, s: Size) => buyCheck(d, pid, s, Date.now()).qty
export { product }
