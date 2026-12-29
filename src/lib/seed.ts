import { DEFAULT_CONFIG, PRODUCTS, STOCK_PLAN, UNIT_PLAN } from './catalog'
import { addLine, freshCheckout, holdLines, markLate, pay, setPurchaseStage, setRentalStage, standardFit, addDeduction } from './engine'
import type { B2BEvent, CartLine, Contact, Address, DemoData, PurchaseStage, RentalStage, Size } from './types'

export const DATA_VERSION = 4
/** The demo opens on this day. Admin > Configuration can move it or follow the real calendar. */
export const DEMO_START = '2026-12-29'
export const DEMO_EVENT = '2027-01-09'

export const PRIYA: Contact = { name: 'Priya Raman', phone: '98400 12345', email: 'priya.raman@example.com' }
export const PRIYA_HOME: Address = { line1: '24 Demo Residency, 3rd Seaward Road', area: 'Thiruvanmiyur', city: 'Chennai', pin: '600041' }
export const blankEvent = (): B2BEvent => ({ type: 'Wedding', location: '', from: '', to: '', count: 20, need: 'mixed', budget: '', sizes: '', delivery: 'Deliver to venue', services: [] })

function build(): DemoData {
  const d = {
    version: DATA_VERSION, clock: DEMO_START, clockLive: false, lang: 'en',
    products: structuredClone(PRODUCTS), units: [], reservations: [], stock: {}, stockHolds: [], config: structuredClone(DEFAULT_CONFIG),
    prefs: { intent: null, occasion: '', audience: '', eventDate: '', size: '', pin: '', fulfil: 'delivery', budget: 0, colour: '', duration: 3, category: '' },
    wishlist: [], cart: [], orders: [], appointments: [], tickets: [], notes: [], reviews: [],
    account: { created: false, name: '', phone: '', email: '', sizes: { women: '', men: '' }, measurements: {} },
    partner: null, enquiries: [], b2bDraft: { event: blankEvent(), lines: [] },
    seq: { rent: 1, buy: 1, mix: 1, b2b: 1, fit: 1, help: 1, id: 100 },
  } as unknown as DemoData
  for (const [pid, plan] of Object.entries(UNIT_PLAN)) for (const [size, n] of Object.entries(plan) as [Size, number][])
    for (let i = 1; i <= n; i++) d.units.push({ id: `${pid.toUpperCase()}-${size}-${i}`, productId: pid, size, status: 'active', alsoForSale: false, blocks: [] })
  for (const [pid, plan] of Object.entries(STOCK_PLAN)) d.stock[pid] = Object.fromEntries(Object.entries(plan).map(([s, n]) => [s, { onHand: n, sold: 0 }]))
  // One Meher in size M is a shared piece: it can be sold, but only when no rental is waiting for it.
  d.units.find((u) => u.id === 'MEHER-M-1')!.alsoForSale = true
  d.units.find((u) => u.id === 'ALISHA-L-1')!.blocks.push({ from: '2026-12-27', to: '2027-01-14', reason: 'Maintenance' })
  d.checkout = freshCheckout(d)

  // Sample bookings from fictional customers, placed through the same rules as any other order.
  const sample = (n: number, contact: Contact, lines: Omit<CartLine, 'id'>[], to: { rental?: RentalStage; purchase?: PurchaseStage }, clock: string, extra?: (ref: string) => void) => {
    d.clock = clock; d.config.autoClock = false
    lines.forEach((l) => addLine(d, l))
    d.checkout.contact = contact; d.checkout.address = { line1: '12 Sample Street', area: 'Adyar', city: 'Chennai', pin: '600020' }
    const bad = holdLines(d, d.cart, 0)
    if (bad.length) throw new Error('Seed order failed: ' + bad[0].message)
    const r = pay(d, 'success', 0)
    if (!r.ok) throw new Error(r.message)
    const o = r.order, old = o.ref, ref = old.replace(/\d{3}$/, String(n))
    o.ref = ref; o.owner = 'sample'
    for (const x of o.rentals) { x.ref = x.ref.replace(old, ref); x.orderRef = ref; const res = d.reservations.find((y) => y.id === x.resId)!; res.ref = x.ref }
    if (o.purchase) { o.purchase.ref = o.purchase.ref.replace(old, ref); o.purchase.orderRef = ref }
    extra?.(ref)
    if (to.rental) o.rentals.forEach((x) => setRentalStage(d, x, to.rental!))
    if (to.purchase && o.purchase) setPurchaseStage(d, o.purchase, to.purchase)
  }
  const rent = (productId: string, size: Size, eventDate: string, duration: 3 | 5 | 7 = 3): Omit<CartLine, 'id'> => ({ mode: 'rent', productId, size, qty: 1, fit: standardFit(), rental: { eventDate, duration, fulfil: 'delivery', atelierId: 'chennai' } })
  const buy = (productId: string, size: Size, qty = 1): Omit<CartLine, 'id'> => ({ mode: 'buy', productId, size, qty, fit: standardFit() })
  const who = (name: string, phone: string): Contact => ({ name, phone, email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com' })

  sample(901, who('Ananya Sample', '90000 10001'), [rent('zohra', 'S', DEMO_EVENT)], {}, '2026-12-18')
  sample(902, who('Kiran Sample', '90000 10002'), [rent('zohra', 'M', '2027-01-10')], {}, '2026-12-19')
  sample(903, who('Meera Sample', '90000 10003'), [rent('aria', 'M', DEMO_EVENT, 5)], {}, '2026-12-20')
  sample(904, who('Rohan Sample', '90000 10004'), [rent('meher', 'M', '2027-01-23')], {}, '2026-12-22')
  sample(905, who('Divya Sample', '90000 10005'), [rent('noor', 'S', '2026-12-24')], { rental: 'inspection' }, '2026-12-15', (ref) => addDeduction(d, ref, 'Pallu tassel repair', 1200, 'Two tassels missing at check-in, photo on file (sample)'))
  sample(906, who('Arjun Sample', '90000 10006'), [rent('devraj', 'L', '2026-12-23')], { rental: 'refund_processing' }, '2026-12-14', (ref) => markLate(d, ref, 0))
  sample(907, who('Nisha Sample', '90000 10007'), [buy('tara', 'M'), buy('meenakshi', 'Free')], { purchase: 'shipped' }, '2026-12-26')
  sample(908, who('Vikram Sample', '90000 10008'), [buy('ishaan', 'L', 2)], { purchase: 'delivered' }, '2026-12-21')
  d.appointments.push(
    { ref: 'AC-FIT-DEMO-901', kind: 'atelier', atelierId: 'chennai', date: '2027-01-02', slot: '12:30 pm', subject: 'Zohra Burgundy Velvet Lehenga', contact: who('Ananya Sample', '90000 10001'), notes: 'Hem check with heels', status: 'confirmed', owner: 'sample' },
    { ref: 'AC-FIT-DEMO-902', kind: 'virtual', atelierId: 'chennai', date: '2027-01-02', slot: '4:00 pm', subject: 'Menswear', contact: who('Rohan Sample', '90000 10004'), notes: 'Sangeet and reception looks', status: 'requested', owner: 'sample' },
  )
  Object.assign(d, { clock: DEMO_START, notes: [], cart: [] })
  d.config.autoClock = true
  d.seq = { ...d.seq, rent: 1, buy: 1, mix: 1, fit: 1, help: 1 }
  d.checkout = { ...freshCheckout(d), contact: { name: '', phone: '', email: '' }, address: { line1: '', area: '', city: '', pin: '' } }
  return d
}
let cache: DemoData | null = null
export const seedData = (): DemoData => structuredClone((cache ??= build()))
