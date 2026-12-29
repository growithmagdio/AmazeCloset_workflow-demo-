/*
 * Business rules for the demo. Every function works on a mutable draft of DemoData and is free of
 * React and browser APIs, so the same rules drive the shop, the admin panel, the presentation
 * scenes and the automated tests.
 */
import { addDays, diffDays, dayMonth, inr, longDate, maxDate, shortDate, weekday } from './format'
import type {
  Appointment, B2BStage, BulkLine, CartLine, Checkout, Contact, DemoData, Duration, Enquiry, Fit, GarmentUnit, Mode, Note, Order, OrderLine,
  PayOutcome, PinZone, Product, Purchase, PurchaseStage, Quote, Rental, RentalPlan, RentalStage, Reservation, ReturnRequest, Size, Totals,
} from './types'

export const id = (d: DemoData, p: string) => `${p}${++d.seq.id}`
const pad = (n: number) => String(n).padStart(3, '0')
export const product = (d: DemoData, pid: string) => d.products.find((p) => p.id === pid)!
export const canRent = (p: Product) => p.commerce !== 'buy'
export const canBuy = (p: Product) => p.commerce !== 'rent'
export const standardFit = (): Fit => ({ type: 'standard', alterations: [], measurements: {}, note: '' })

/* ------------------------------------------------ service area ------------------------------------------------ */
export const zoneFor = (d: DemoData, pin: string): PinZone | null => d.config.zones.find((z) => pin.startsWith(z.prefix)) ?? null
export const atelier = (d: DemoData, aid: string) => d.config.ateliers.find((a) => a.id === aid) ?? d.config.ateliers[0]

/* ------------------------------------------------ alterations ------------------------------------------------- */
export const alterOptions = (d: DemoData, p: Product, mode: Mode) =>
  d.config.alterations.filter((a) => p.alterations.includes(a.id) && a.forModes.includes(mode))
export const alterCost = (d: DemoData, fit: Fit) =>
  fit.type === 'standard' ? 0 : d.config.alterations.filter((a) => fit.alterations.includes(a.id)).reduce((s, a) => s + a.price, 0)
export const alterDays = (d: DemoData, fit: Fit) =>
  fit.type === 'standard' ? 0 : Math.max(0, ...d.config.alterations.filter((a) => fit.alterations.includes(a.id)).map((a) => a.days))
export const fitLabel = (d: DemoData, fit: Fit) =>
  fit.type === 'standard' ? 'Standard size' : fit.type === 'custom' ? 'Custom fit request' : d.config.alterations.filter((a) => fit.alterations.includes(a.id)).map((a) => a.label).join(', ')

/* ------------------------------------------------ rental calendar --------------------------------------------- */
/** 3 days = the day before, the event, the day after. 5 and 7 days add a day on each side. */
export const rentalWindow = (eventDate: string, duration: Duration) => {
  const side = (duration - 1) / 2
  return { from: addDays(eventDate, -side), to: addDays(eventDate, side) }
}
export const blockedWindow = (d: DemoData, w: { from: string; to: string }, extraPrep = 0) => ({
  blockFrom: addDays(w.from, -(d.config.prepBuffer + extraPrep)),
  blockTo: addDays(w.to, d.config.cleaningBuffer),
})
const hits = (aFrom: string, aTo: string, bFrom: string, bTo: string) => aFrom <= bTo && bFrom <= aTo
const live = (r: { status: string; expiresAt?: number }, now: number) => r.status === 'confirmed' || (r.status === 'hold' && (!r.expiresAt || r.expiresAt > now))

export const unitClash = (d: DemoData, u: GarmentUnit, from: string, to: string, now: number) => {
  const block = u.blocks.find((b) => hits(b.from, b.to, from, to))
  if (block) return { kind: block.reason, until: block.to }
  const res = d.reservations.find((r) => r.unitId === u.id && live(r, now) && hits(r.blockFrom, r.blockTo, from, to))
  return res ? { kind: 'Reserved', until: res.blockTo } : null
}
export const unitsOf = (d: DemoData, pid: string, size?: Size) => d.units.filter((u) => u.productId === pid && u.status === 'active' && (!size || u.size === size))

export type RentCheck =
  | { ok: true; unit: GarmentUnit; from: string; to: string; blockFrom: string; blockTo: string; free: number }
  | { ok: false; code: 'date' | 'past' | 'soon' | 'size' | 'booked'; message: string; next?: string }

export function rentCheck(d: DemoData, pid: string, size: Size, eventDate: string, duration: Duration, now = 0, extraPrep = 0, findNext = true): RentCheck {
  if (!eventDate) return { ok: false, code: 'date', message: 'Choose your event date to check this piece.' }
  const p = product(d, pid)
  if (!canRent(p)) return { ok: false, code: 'size', message: 'This piece is for purchase only.' }
  const w = rentalWindow(eventDate, duration)
  const b = blockedWindow(d, w, extraPrep)
  const next = (from: string) => (findNext ? nextEventDate(d, pid, size, from, duration, now, extraPrep) : undefined)
  if (eventDate < d.clock) return { ok: false, code: 'past', message: 'That date has passed. Choose a later event date.', next: next(d.clock) }
  if (b.blockFrom < d.clock) {
    return { ok: false, code: 'soon', message: `We need ${d.config.prepBuffer + extraPrep} days to prepare and deliver this piece, so this date is too close.`, next: next(d.clock) }
  }
  const units = unitsOf(d, pid, size)
  if (!units.length) return { ok: false, code: 'size', message: `Size ${size} is not in the rental wardrobe for this piece.` }
  const free = units.filter((u) => !unitClash(d, u, b.blockFrom, b.blockTo, now))
  if (!free.length) return { ok: false, code: 'booked', message: `Size ${size} is already reserved around ${longDate(eventDate)}.`, next: next(addDays(eventDate, 1)) }
  return { ok: true, unit: free[0], ...w, ...b, free: free.length }
}
export function nextEventDate(d: DemoData, pid: string, size: Size, from: string, duration: Duration, now = 0, extraPrep = 0) {
  for (let i = 0, day = from; i < 150; i++, day = addDays(day, 1)) if (rentCheck(d, pid, size, day, duration, now, extraPrep, false).ok) return day
  return undefined
}
/** Sizes free for a date. Used by cards and by Find My Look. */
export const freeSizes = (d: DemoData, p: Product, eventDate: string, duration: Duration, now = 0) =>
  p.sizes.filter((s) => rentCheck(d, p.id, s, eventDate, duration, now, 0, false).ok)

/* ------------------------------------------------ purchase stock ---------------------------------------------- */
export interface BuyCheck { qty: number; sharedUnits: GarmentUnit[]; sharedHeldUntil: string | null }
/** Stock on the shelf, plus shared pieces that no rental customer is waiting for. */
export function buyCheck(d: DemoData, pid: string, size: Size, now = 0): BuyCheck {
  const s = d.stock[pid]?.[size]
  const held = d.stockHolds.filter((h) => h.productId === pid && h.size === size && live({ status: h.status === 'hold' ? 'hold' : 'x', expiresAt: h.expiresAt }, now))
  const heldUnits = new Set(held.flatMap((h) => h.unitIds))
  const heldQty = held.reduce((n, h) => n + h.qty - h.unitIds.length, 0)
  const shared = d.units.filter((u) => u.productId === pid && u.size === size && u.status === 'active' && u.alsoForSale && !heldUnits.has(u.id))
  const busy = (u: GarmentUnit) => d.reservations.filter((r) => r.unitId === u.id && live(r, now) && r.blockTo >= d.clock)
  const free = shared.filter((u) => !busy(u).length)
  const blocked = shared.filter((u) => busy(u).length)
  const until = blocked.flatMap(busy).map((r) => r.blockTo).sort().at(-1) ?? null
  return { qty: Math.max(0, (s ? s.onHand - s.sold : 0) - heldQty) + free.length, sharedUnits: free, sharedHeldUntil: until }
}
export const buySizes = (d: DemoData, p: Product, now = 0) => p.sizes.filter((s) => buyCheck(d, p.id, s, now).qty > 0)
export const purchaseEta = (d: DemoData, pin: string, fits: Fit[], express = false) => {
  const travel = zoneFor(d, pin)?.days ?? 3
  const alter = Math.max(0, ...fits.map((f) => alterDays(d, f)))
  return addDays(d.clock, (express ? 1 : 2) + alter + (express ? Math.ceil(travel / 2) : travel))
}

/* ------------------------------------------------ bag and totals ---------------------------------------------- */
export const rentPrice = (p: Product, days: Duration) => p.rent[days]
export const lineUnit = (d: DemoData, l: CartLine) => { const p = product(d, l.productId); return l.mode === 'rent' ? rentPrice(p, l.rental!.duration) : p.buyPrice }
export const checkoutLines = (d: DemoData) => (d.checkout.only ? d.cart.filter((l) => d.checkout.only!.includes(l.id)) : d.cart)

export function totalsFor(d: DemoData, lines: CartLine[], express = false): Totals {
  const c = d.config
  const rent = lines.filter((l) => l.mode === 'rent'), buy = lines.filter((l) => l.mode === 'buy')
  const rentSubtotal = rent.reduce((s, l) => s + lineUnit(d, l), 0)
  const buySubtotal = buy.reduce((s, l) => s + lineUnit(d, l) * l.qty, 0)
  const alterations = lines.reduce((s, l) => s + alterCost(d, l.fit) * l.qty, 0)
  const deposits = rent.reduce((s, l) => s + product(d, l.productId).deposit, 0)
  const delivery = (rent.some((l) => l.rental!.fulfil === 'delivery') ? c.rentDelivery : 0) + (buy.length ? (express ? c.expressDelivery : c.buyDelivery) : 0)
  const discount = Math.round((buySubtotal * c.purchaseDiscountPct) / 100)
  const taxable = rentSubtotal + buySubtotal + alterations + delivery - discount
  const taxIncluded = c.taxMode === 'inclusive' ? Math.round((taxable * c.taxRate) / (100 + c.taxRate)) : 0
  const taxAdded = c.taxMode === 'exclusive' ? Math.round((taxable * c.taxRate) / 100) : 0
  return { rentSubtotal, buySubtotal, alterations, deposits, delivery, discount, taxIncluded, taxAdded, total: taxable + deposits + taxAdded }
}

/* ------------------------------------------------ holds ------------------------------------------------------- */
export interface LineIssue { lineId: string; message: string; next?: string }

export function releaseHold(d: DemoData) {
  const h = d.checkout.hold
  if (!h) return
  d.reservations = d.reservations.filter((r) => !(h.resIds.includes(r.id) && r.status === 'hold'))
  d.stockHolds = d.stockHolds.filter((s) => !(h.stockHoldIds.includes(s.id) && s.status === 'hold'))
  d.checkout.hold = null
}
/** Reserve every line in turn, so two lines can never claim the same garment. Undone if commit is false or any line fails. */
export function holdLines(d: DemoData, lines: CartLine[], now: number, commit = true): LineIssue[] {
  releaseHold(d)
  const issues: LineIssue[] = [], resIds: string[] = [], stockHoldIds: string[] = [], byLine: Record<string, string> = {}
  const expiresAt = now + d.config.holdMinutes * 60000
  for (const l of lines) {
    if (l.mode === 'rent') {
      const c = rentCheck(d, l.productId, l.size, l.rental!.eventDate, l.rental!.duration, now, alterDays(d, l.fit))
      if (!c.ok) { issues.push({ lineId: l.id, message: c.message, next: c.next }); continue }
      const r: Reservation = { id: id(d, 'res-'), unitId: c.unit.id, productId: l.productId, size: l.size, from: c.from, to: c.to, blockFrom: c.blockFrom, blockTo: c.blockTo, status: 'hold', expiresAt }
      d.reservations.push(r); resIds.push(r.id); byLine[l.id] = r.id
    } else {
      const c = buyCheck(d, l.productId, l.size, now)
      if (c.qty < l.qty) {
        issues.push({ lineId: l.id, message: c.qty ? `Only ${c.qty} left in size ${l.size}. Reduce the quantity to continue.` : `Size ${l.size} is out of stock for purchase.` })
        continue
      }
      const ownStock = c.qty - c.sharedUnits.length
      const h = { id: id(d, 'sh-'), productId: l.productId, size: l.size, qty: l.qty, unitIds: c.sharedUnits.slice(0, Math.max(0, l.qty - ownStock)).map((u) => u.id), status: 'hold' as const, expiresAt }
      d.stockHolds.push(h); stockHoldIds.push(h.id); byLine[l.id] = h.id
    }
  }
  d.checkout.hold = { expiresAt, resIds, stockHoldIds, byLine }
  if (issues.length || !commit) releaseHold(d)
  return issues
}
/** Availability check for display, leaving no hold behind. */
export const checkLines = (d: DemoData, lines: CartLine[], now: number) => holdLines(structuredClone(d), lines, now, false)

/* ------------------------------------------------ notifications (previews only) ------------------------------- */
export function notify(d: DemoData, ref: string, to: Contact, body: string, channels: Note['channel'][] = ['WhatsApp']) {
  for (const channel of channels) d.notes.unshift({ id: id(d, 'n-'), channel, to: channel === 'Email' ? to.email : to.phone, body, at: d.clock, ref })
}

/* ------------------------------------------------ placing an order -------------------------------------------- */
export const freshCheckout = (d: DemoData): Checkout => ({
  key: `chk-${++d.seq.id}`, only: null, contact: d.checkout?.contact ?? { name: '', phone: '', email: '' }, address: d.checkout?.address ?? { line1: '', area: '', city: '', pin: '' },
  buyFulfil: 'standard', accepted: false, method: 'upi', status: 'idle', attempts: 0, hold: null,
})
export type PlaceResult = { ok: true; order: Order; repeated: boolean } | { ok: false; code: 'expired' | 'nohold' | 'failed' | 'pending'; message: string }

export function pay(d: DemoData, outcome: PayOutcome, now: number): PlaceResult {
  const co = d.checkout
  const done = d.orders.find((o) => o.key === co.key)
  if (done) return { ok: true, order: done, repeated: true }
  if (!co.hold) return { ok: false, code: 'nohold', message: 'Your pieces are not on hold. Go back to checkout so we can check them again.' }
  if (co.hold.expiresAt <= now) {
    releaseHold(d); co.status = 'expired'
    return { ok: false, code: 'expired', message: 'The hold on your pieces has ended. Nothing was charged. Check availability again to continue.' }
  }
  co.attempts++
  if (outcome === 'failed') { co.status = 'failed'; return { ok: false, code: 'failed', message: 'The payment did not go through. Nothing was charged and your pieces are still on hold.' } }
  if (outcome === 'pending') { co.status = 'pending'; return { ok: false, code: 'pending', message: 'Your bank has not confirmed the payment yet. We will keep your pieces on hold while we wait.' } }
  return { ok: true, order: confirmOrder(d), repeated: false }
}

export const toOrderLine = (d: DemoData, l: CartLine): OrderLine => {
  const p = product(d, l.productId)
  return { productId: p.id, name: p.name, image: p.images[0].src, size: l.size, qty: l.qty, unitPrice: lineUnit(d, l), fit: structuredClone(l.fit), alterCharge: alterCost(d, l.fit) * l.qty }
}

function confirmOrder(d: DemoData): Order {
  const co = d.checkout, lines = checkoutLines(d), hold = co.hold!
  const rent = lines.filter((l) => l.mode === 'rent'), buy = lines.filter((l) => l.mode === 'buy')
  const kind: Order['kind'] = rent.length && buy.length ? 'mixed' : rent.length ? 'rental' : 'purchase'
  const seqKey = kind === 'mixed' ? 'mix' : kind === 'rental' ? 'rent' : 'buy'
  const ref = `AC-${kind === 'mixed' ? 'MIX' : kind === 'rental' ? 'RENT' : 'BUY'}-DEMO-${pad(d.seq[seqKey]++)}`
  const express = co.buyFulfil === 'express'
  const totals = totalsFor(d, lines, express)
  const rentals: Rental[] = rent.map((l, i) => {
    const res = d.reservations.find((r) => r.id === hold.byLine[l.id])!
    const rref = rent.length === 1 && !buy.length ? ref : `${ref}-R${i + 1}`
    Object.assign(res, { status: 'confirmed', ref: rref, expiresAt: undefined })
    return {
      ref: rref, orderRef: ref, line: toOrderLine(d, l), plan: { ...l.rental! }, deliveryDate: res.from, returnDate: res.to, deposit: product(d, l.productId).deposit,
      resId: res.id, unitId: res.unitId, stage: 'confirmed', log: [{ stage: 'confirmed', at: d.clock }], customFit: l.fit.type === 'custom' ? 'pending' : 'none',
      returnMode: '', returnSlot: '', lateDays: 0, deductions: [], inspectionNote: '', deductionAccepted: false, refunded: 0,
    }
  })
  for (const l of buy) {
    const h = d.stockHolds.find((x) => x.id === hold.byLine[l.id])!
    h.status = 'converted'
    const own = h.qty - h.unitIds.length
    if (own) d.stock[l.productId]![l.size]!.sold += own
    for (const u of d.units) if (h.unitIds.includes(u.id)) u.status = 'sold'
  }
  const purchase: Purchase | null = buy.length
    ? { ref: rent.length ? `${ref}-P1` : ref, orderRef: ref, lines: buy.map((l) => toOrderLine(d, l)), stage: 'confirmed', log: [{ stage: 'confirmed', at: d.clock }], eta: purchaseEta(d, co.address.pin, buy.map((l) => l.fit), express), express, requests: [] }
    : null
  const order: Order = {
    ref, key: co.key, kind, owner: 'session', createdAt: d.clock, contact: { ...co.contact }, address: { ...co.address },
    payment: { method: co.method, amount: totals.total, status: 'paid', attempts: co.attempts, txn: `SIM-${pad(d.seq.id)}-${co.attempts}` }, totals, rentals, purchase,
  }
  d.orders.unshift(order)
  const used = new Set(lines.map((l) => l.id))
  d.cart = d.cart.filter((l) => !used.has(l.id))
  co.hold = null
  const what = [...rentals.map((r) => `${r.line.name}, arriving ${shortDate(r.deliveryDate)}`), ...(purchase ? [`${purchase.lines.map((l) => l.name).join(', ')}, expected ${shortDate(purchase.eta)}`] : [])].join('; ')
  notify(d, ref, order.contact, `Thank you, ${order.contact.name.split(' ')[0]}. ${ref} is confirmed: ${what}. Total ${inr(totals.total)}${totals.deposits ? `, including a refundable deposit of ${inr(totals.deposits)}` : ''}.`, ['WhatsApp', 'Email'])
  d.checkout = freshCheckout(d)
  return order
}

/* ------------------------------------------------ rental lifecycle -------------------------------------------- */
export const RENTAL_LABEL: Record<RentalStage, string> = {
  confirmed: 'Booking confirmed', fitting: 'Fitting scheduled', alterations: 'Alterations in progress', qc: 'Quality inspection completed', ready: 'Ready for dispatch', delivered: 'Delivered',
  return_scheduled: 'Return scheduled', return_collected: 'Return collected', return_received: 'Return received', inspection: 'Garment inspection', deduction_review: 'Deduction review',
  refund_approved: 'Refund approved', refund_processing: 'Refund processing', refunded: 'Refund completed',
}
export const rentalFlow = (r: Rental): RentalStage[] => [
  'confirmed', ...(r.line.fit.type === 'standard' ? [] : (['fitting', 'alterations'] as const)), 'qc', 'ready', 'delivered', 'return_scheduled', 'return_collected', 'return_received', 'inspection',
  ...(r.deductions.length ? (['deduction_review'] as const) : []), 'refund_approved', 'refund_processing', 'refunded',
]
export const isPast = (r: Rental, s: RentalStage) => { const f = rentalFlow(r); return f.indexOf(r.stage) >= f.indexOf(s) }
export const allRentals = (d: DemoData) => d.orders.flatMap((o) => o.rentals)
export const findRental = (d: DemoData, ref: string) => allRentals(d).find((r) => r.ref === ref)
export const findOrder = (d: DemoData, ref: string) => d.orders.find((o) => o.ref === ref)
export const deductionTotal = (r: Rental) => Math.min(r.deposit, r.deductions.reduce((s, x) => s + x.amount, 0))
export const refundable = (r: Rental) => r.deposit - deductionTotal(r)

export function rentalDate(d: DemoData, r: Rental, s: RentalStage): string {
  const back = addDays(r.returnDate, r.lateDays)
  const map: Record<RentalStage, string> = {
    confirmed: r.log[0]?.at ?? d.clock, fitting: addDays(r.deliveryDate, -5), alterations: addDays(r.deliveryDate, -4), qc: addDays(r.deliveryDate, -2), ready: addDays(r.deliveryDate, -1), delivered: r.deliveryDate,
    return_scheduled: r.plan.eventDate, return_collected: back, return_received: addDays(back, 1), inspection: addDays(back, 2), deduction_review: addDays(back, 2),
    refund_approved: addDays(back, 3), refund_processing: addDays(back, 3), refunded: addDays(back, 5),
  }
  return map[s]
}
const moveClock = (d: DemoData, to: string) => { if (d.config.autoClock) d.clock = maxDate(d.clock, to) }

export function advanceRental(d: DemoData, ref: string): string | null {
  const r = findRental(d, ref)
  if (!r) return 'Booking not found.'
  if (r.customFit === 'pending') { return 'Approve or decline the custom fit request first.' }
  const flow = rentalFlow(r)
  const next = flow[flow.indexOf(r.stage) + 1]
  if (!next) return 'This booking is complete.'
  if (r.stage === 'deduction_review' && !r.deductionAccepted) return 'The customer has not responded to the deduction yet. Record their response first.'
  setRentalStage(d, r, next)
  return null
}
export function setRentalStage(d: DemoData, r: Rental, to: RentalStage) {
  const flow = rentalFlow(r)
  const order = d.orders.find((o) => o.ref === r.orderRef)!
  for (let i = flow.indexOf(r.stage) + 1; i <= flow.indexOf(to); i++) {
    const s = flow[i]
    moveClock(d, rentalDate(d, r, s))
    r.stage = s
    r.log.push({ stage: s, at: d.clock })
    const pickup = r.plan.fulfil === 'pickup'
    if (s === 'return_scheduled' && !r.returnMode) { r.returnMode = pickup ? 'dropoff' : 'collection'; r.returnSlot = r.returnSlot || '4 pm to 7 pm' }
    if (s === 'return_received') {
      const res = d.reservations.find((x) => x.id === r.resId)
      if (res) { res.status = 'completed'; const u = d.units.find((x) => x.id === r.unitId); u?.blocks.push({ from: d.clock, to: addDays(d.clock, d.config.cleaningBuffer), reason: 'Cleaning' }) }
    }
    if (s === 'refunded') r.refunded = refundable(r)
    const say: Partial<Record<RentalStage, string>> = {
      ready: `${r.line.name} has passed quality inspection and is ${pickup ? `ready to collect on ${shortDate(r.deliveryDate)}` : `packed for delivery on ${shortDate(r.deliveryDate)}`}.`,
      delivered: `${r.line.name} is with you. Please return it by ${longDate(r.returnDate)}. No washing or ironing needed.`,
      return_scheduled: `Your return is booked for ${longDate(addDays(r.returnDate, r.lateDays))}, ${r.returnSlot}.`,
      return_received: `${r.line.name} is back at the atelier. We will inspect it before releasing your deposit.`,
      deduction_review: `We found something to talk through on ${r.line.name}. Please review the proposed deduction of ${inr(deductionTotal(r))}.`,
      refund_approved: `Your deposit refund of ${inr(refundable(r))} is approved.`,
      refunded: `${inr(refundable(r))} has been refunded for ${r.ref} (simulated).`,
    }
    if (say[s]) notify(d, r.ref, order.contact, say[s]!)
  }
}
export function resolveCustomFit(d: DemoData, ref: string, approve: boolean) {
  const r = findRental(d, ref)
  if (!r || r.customFit !== 'pending') return
  const order = d.orders.find((o) => o.ref === r.orderRef)!
  if (approve) { r.customFit = 'approved'; notify(d, r.ref, order.contact, `Our tailors have confirmed your custom fit for ${r.line.name}.`) }
  else {
    r.customFit = 'none'; r.line.fit = { ...r.line.fit, type: 'standard', alterations: [] }
    notify(d, r.ref, order.contact, `We cannot make that change without harming the garment, so we have kept your standard size ${r.line.size}. The ${inr(r.line.alterCharge)} fitting charge will be returned.`)
    order.totals.alterations -= r.line.alterCharge; order.totals.total -= r.line.alterCharge; r.line.alterCharge = 0
  }
}
export function markLate(d: DemoData, ref: string, days: number) {
  const r = findRental(d, ref)
  if (!r) return
  r.lateDays = days
  r.deductions = r.deductions.filter((x) => !x.label.startsWith('Late return'))
  if (days > 0) r.deductions.unshift({ label: `Late return, ${days} ${days === 1 ? 'day' : 'days'}`, amount: days * d.config.lateFeePerDay, evidence: `Due ${dayMonth(r.returnDate)}, collected ${dayMonth(addDays(r.returnDate, days))}` })
  const res = d.reservations.find((x) => x.id === r.resId)
  if (res) res.blockTo = addDays(addDays(r.returnDate, days), d.config.cleaningBuffer)
}
export function addDeduction(d: DemoData, ref: string, label: string, amount: number, evidence: string) {
  const r = findRental(d, ref)
  if (r) { r.deductions.push({ label, amount, evidence }); r.deductionAccepted = false }
}
export function respondDeduction(d: DemoData, ref: string, accept: boolean) {
  const r = findRental(d, ref)
  if (!r) return
  const order = d.orders.find((o) => o.ref === r.orderRef)!
  if (accept) { r.deductionAccepted = true; setRentalStage(d, r, 'refund_approved') }
  else openTicket(d, 'Deposit and refund', `Please review the deduction on ${r.ref} with me before it is applied.`, r.ref, order.contact)
}
export function scheduleReturn(d: DemoData, ref: string, mode: 'collection' | 'dropoff', slot: string) {
  const r = findRental(d, ref)
  if (!r) return
  r.returnMode = mode; r.returnSlot = slot
  if (r.stage === 'delivered') setRentalStage(d, r, 'return_scheduled')
}

/* ------------------------------------------------ purchase lifecycle ------------------------------------------ */
export const PURCHASE_LABEL: Record<PurchaseStage, string> = {
  confirmed: 'Order confirmed', alterations: 'Alterations in progress', qc: 'Quality checked', packed: 'Packed', shipped: 'Shipped', out: 'Out for delivery', delivered: 'Delivered',
}
export const purchaseFlow = (p: Purchase): PurchaseStage[] => ['confirmed', ...(p.lines.some((l) => l.fit.type !== 'standard') ? (['alterations'] as const) : []), 'qc', 'packed', 'shipped', 'out', 'delivered']
export const findPurchase = (d: DemoData, ref: string) => d.orders.map((o) => o.purchase).find((p) => p && (p.ref === ref || p.orderRef === ref)) ?? null
export function purchaseDate(p: Purchase, s: PurchaseStage) {
  const start = p.log[0].at, total = Math.max(1, diffDays(start, p.eta)), flow = purchaseFlow(p)
  if (s === 'delivered' || s === 'out') return p.eta
  return addDays(start, Math.floor((flow.indexOf(s) / (flow.length - 1)) * total))
}
export function advancePurchase(d: DemoData, ref: string): string | null {
  const p = findPurchase(d, ref)
  if (!p) return 'Order not found.'
  const flow = purchaseFlow(p), next = flow[flow.indexOf(p.stage) + 1]
  if (!next) return 'This order has been delivered.'
  setPurchaseStage(d, p, next)
  return null
}
export function setPurchaseStage(d: DemoData, p: Purchase, to: PurchaseStage) {
  const flow = purchaseFlow(p), order = d.orders.find((o) => o.ref === p.orderRef)!
  for (let i = flow.indexOf(p.stage) + 1; i <= flow.indexOf(to); i++) {
    const s = flow[i]
    moveClock(d, purchaseDate(p, s))
    p.stage = s; p.log.push({ stage: s, at: d.clock })
    if (s === 'shipped') notify(d, p.ref, order.contact, `${p.ref} is on its way. Expected ${longDate(p.eta)}.`)
    if (s === 'delivered') notify(d, p.ref, order.contact, `${p.ref} has been delivered. It is yours to keep.`)
  }
}
export function returnEligibility(d: DemoData, p: Purchase, i: number): { ok: boolean; reason: string; until?: string } {
  const l = p.lines[i], c = d.config, pr = product(d, l.productId)
  if (p.stage !== 'delivered') return { ok: false, reason: 'Returns open once the order is delivered.' }
  if (p.requests.some((r) => r.productId === l.productId && r.size === l.size)) return { ok: false, reason: 'A request is already open for this piece.' }
  if (!pr.returnable) return { ok: false, reason: 'This piece is final sale.' }
  if (l.fit.type !== 'standard' && !c.alteredReturnable) return { ok: false, reason: 'Altered pieces cannot be returned. Our tailors can still correct the fit.' }
  const until = addDays(p.log.at(-1)!.at, c.returnDays)
  if (d.clock > until) return { ok: false, reason: `The ${c.returnDays}-day return window closed on ${longDate(until)}.` }
  return { ok: true, reason: `Return${c.exchangeAllowed ? ' or exchange' : ''} until ${longDate(until)}`, until }
}
export function requestReturn(d: DemoData, ref: string, i: number, type: 'return' | 'exchange', reason: string, newSize?: Size): string | null {
  const p = findPurchase(d, ref)
  if (!p) return 'Order not found.'
  const e = returnEligibility(d, p, i)
  if (!e.ok) return e.reason
  const l = p.lines[i]
  if (type === 'exchange') {
    if (!newSize || newSize === l.size) return 'Choose a different size for the exchange.'
    if (buyCheck(d, l.productId, newSize).qty < l.qty) return `Size ${newSize} is out of stock. Choose another size, or ask for a refund.`
    d.stockHolds.push({ id: id(d, 'sh-'), productId: l.productId, size: newSize, qty: l.qty, unitIds: [], status: 'hold' })
  }
  const req: ReturnRequest = { id: `${p.ref}-${type === 'return' ? 'RET' : 'EXC'}${p.requests.length + 1}`, orderRef: p.orderRef, productId: l.productId, name: l.name, size: l.size, type, newSize, reason, amount: type === 'return' ? l.unitPrice * l.qty : 0, stage: 'requested', log: [{ stage: 'requested', at: d.clock }] }
  p.requests.push(req)
  const order = d.orders.find((o) => o.ref === p.orderRef)!
  notify(d, p.ref, order.contact, `We have your ${type} request for ${l.name}. We will confirm the pickup shortly.`)
  return null
}
export const requestFlow: ReturnRequest['stage'][] = ['requested', 'approved', 'pickup', 'received', 'processing', 'completed']
export const requestLabel = (r: ReturnRequest, s: ReturnRequest['stage']) =>
  ({ requested: 'Request received', approved: 'Approved', pickup: 'Pickup arranged', received: 'Received and checked', processing: r.type === 'return' ? 'Refund processing' : `Size ${r.newSize} on its way`, completed: r.type === 'return' ? 'Refund completed' : 'Exchange completed' })[s]
export function advanceRequest(d: DemoData, reqId: string): string | null {
  for (const o of d.orders) for (const r of o.purchase?.requests ?? []) {
    if (r.id !== reqId) continue
    const next = requestFlow[requestFlow.indexOf(r.stage) + 1]
    if (!next) return 'This request is complete.'
    if (d.config.autoClock) d.clock = addDays(d.clock, 1)
    r.stage = next; r.log.push({ stage: next, at: d.clock })
    const line = o.purchase!.lines.find((l) => l.productId === r.productId && l.size === r.size)!
    if (next === 'received') { const s = d.stock[r.productId]?.[r.size]; if (s) s.sold = Math.max(0, s.sold - line.qty) }
    if (next === 'completed' && r.type === 'exchange') {
      const h = d.stockHolds.find((x) => x.productId === r.productId && x.size === r.newSize && x.status === 'hold' && !x.expiresAt)
      if (h) { h.status = 'converted'; d.stock[r.productId]![r.newSize!]!.sold += h.qty }
    }
    if (next === 'completed') notify(d, o.ref, o.contact, r.type === 'return' ? `${inr(r.amount)} has been refunded for ${r.name} (simulated).` : `Your exchange for ${r.name} in size ${r.newSize} is complete.`)
    return null
  }
  return 'Request not found.'
}

/* ------------------------------------------------ appointments and support ------------------------------------ */
export const SLOTS = ['11:00 am', '12:30 pm', '2:30 pm', '4:00 pm', '5:30 pm']
export function slotsFor(d: DemoData, date: string, atelierId: string, kind: Appointment['kind']) {
  if (!date || date < d.clock || weekday(date) === 2) return []
  return SLOTS.filter((s) => !d.appointments.some((a) => a.date === date && a.slot === s && a.status !== 'cancelled' && (kind === 'virtual' ? a.kind === 'virtual' : a.kind !== 'virtual' && a.atelierId === atelierId)))
}
export function bookAppointment(d: DemoData, a: Omit<Appointment, 'ref' | 'status' | 'owner'>): Appointment | null {
  if (!slotsFor(d, a.date, a.atelierId, a.kind).includes(a.slot)) return null
  const appt: Appointment = { ...a, ref: `AC-FIT-DEMO-${pad(d.seq.fit++)}`, status: 'confirmed', owner: 'session' }
  d.appointments.unshift(appt)
  notify(d, appt.ref, a.contact, `Your ${a.kind === 'virtual' ? 'video consultation' : a.kind === 'styling' ? 'styling session' : 'fitting'} is booked for ${longDate(a.date)} at ${a.slot}.`, ['WhatsApp', 'SMS'])
  return appt
}
export function openTicket(d: DemoData, topic: string, message: string, about: string, to?: Contact) {
  const ref = `AC-HELP-DEMO-${pad(d.seq.help++)}`
  d.tickets.unshift({ ref, topic, message, about, status: 'open', at: d.clock })
  if (to?.phone) notify(d, ref, to, `We have your message about ${topic.toLowerCase()}. A concierge will reply here.`)
  return ref
}

/* ------------------------------------------------ B2B --------------------------------------------------------- */
export const bulkQty = (l: BulkLine) => Object.values(l.sizes).reduce((s, n) => s + (n || 0), 0)
export const b2bWindow = (ev: { from: string; to: string }) => ({ from: addDays(ev.from, -1), to: addDays(ev.to, 1) })
export function b2bRentRate(p: Product, days: number) {
  const tier = ([3, 5, 7] as Duration[]).find((t) => t >= days)
  return tier ? p.rent[tier] : Math.round((p.rent[7] + (days - 7) * (p.rent[7] / 7) * 0.6) / 10) * 10
}
export interface Shortage { lineId: string; productId: string; size: Size; asked: number; free: number }
export function b2bShortages(d: DemoData, lines: BulkLine[], ev: { from: string; to: string }, now = 0): Shortage[] {
  if (!ev.from || !ev.to) return []
  const w = b2bWindow(ev), b = blockedWindow(d, w), out: Shortage[] = []
  for (const l of lines) for (const [size, asked] of Object.entries(l.sizes) as [Size, number][]) {
    if (!asked) continue
    const free = l.mode === 'rent' ? unitsOf(d, l.productId, size).filter((u) => !unitClash(d, u, b.blockFrom, b.blockTo, now)).length : buyCheck(d, l.productId, size, now).qty
    if (asked > free) out.push({ lineId: l.id, productId: l.productId, size, asked, free })
  }
  return out
}
export function buildQuote(d: DemoData, lines: BulkLine[], ev: { from: string; to: string }, version: number, extraPct = 0, note = ''): Quote {
  const c = d.config, days = diffDays(ev.from, ev.to) + 3
  const total = lines.reduce((s, l) => s + bulkQty(l), 0)
  const pct = (total >= 10 ? c.b2bBulkPct : 0) + extraPct
  const ql = lines.map((l) => {
    const p = product(d, l.productId), qty = bulkQty(l), unit = l.mode === 'rent' ? b2bRentRate(p, days) : p.buyPrice, gross = unit * qty
    return { productId: p.id, mode: l.mode, qty, unit, gross, discountPct: pct, net: Math.round(gross * (1 - pct / 100)), deposit: l.mode === 'rent' ? Math.round((p.deposit * qty) / 2) : 0 }
  })
  const sum = (f: (x: (typeof ql)[number]) => number) => ql.reduce((s, x) => s + f(x), 0)
  const rentNet = sum((x) => (x.mode === 'rent' ? x.net : 0)), buyNet = sum((x) => (x.mode === 'buy' ? x.net : 0)), deposit = sum((x) => x.deposit)
  const fitting = lines.filter((l) => l.fitting).reduce((s, l) => s + bulkQty(l) * 450, 0), logistics = total ? 6500 : 0
  const tax = Math.round(((rentNet + buyNet + fitting + logistics) * c.taxRate) / 100)
  return { version, status: 'issued', lines: ql, rentNet, buyNet, fitting, logistics, tax, deposit, total: rentNet + buyNet + fitting + logistics + tax + deposit, terms: '40% to confirm, 60% before dispatch. Deposit invoiced with the balance.', validUntil: addDays(d.clock, 10), note }
}
export const findEnquiry = (d: DemoData, ref: string) => d.enquiries.find((e) => e.ref === ref)
const b2bLog = (d: DemoData, e: Enquiry, stage: string) => e.log.push({ stage, at: d.clock })
const partnerContact = (e: Enquiry): Contact => ({ name: e.partner.contact, phone: e.partner.phone, email: e.partner.email })

export function submitEnquiry(d: DemoData): Enquiry | null {
  if (!d.partner || !d.b2bDraft.lines.some(bulkQty)) return null
  const e: Enquiry = {
    ref: `AC-B2B-DEMO-${pad(d.seq.b2b++)}`, partner: { ...d.partner }, event: structuredClone(d.b2bDraft.event), lines: structuredClone(d.b2bDraft.lines.filter(bulkQty)), stage: 'submitted',
    quotes: [], revisionNote: '', resIds: [], stockHoldIds: [], milestones: [], sessions: [], deductions: [], log: [],
  }
  b2bLog(d, e, 'Enquiry submitted')
  d.enquiries.unshift(e)
  d.b2bDraft.lines = []
  notify(d, e.ref, partnerContact(e), `${e.ref}: we have your request for ${e.lines.reduce((s, l) => s + bulkQty(l), 0)} pieces. Your account manager will prepare a quotation.`, ['WhatsApp', 'Email'])
  return e
}
export function issueQuote(d: DemoData, ref: string, extraPct = 0, note = '') {
  const e = findEnquiry(d, ref)
  if (!e) return
  e.quotes.forEach((q) => { if (q.status !== 'accepted') q.status = 'superseded' })
  e.quotes.push(buildQuote(d, e.lines, e.event, e.quotes.length + 1, extraPct, note))
  e.stage = 'quoted'
  b2bLog(d, e, `Quotation version ${e.quotes.length} issued`)
  notify(d, ref, partnerContact(e), `Quotation version ${e.quotes.length} for ${ref} is ready: ${inr(e.quotes.at(-1)!.total)}.`, ['Email'])
}
export function requestRevision(d: DemoData, ref: string, note: string) {
  const e = findEnquiry(d, ref)
  if (!e?.quotes.length) return
  e.quotes.at(-1)!.status = 'revision_requested'; e.revisionNote = note; e.stage = 'revision'
  b2bLog(d, e, 'Revision requested')
}
/** Accepting a quotation reserves each rental garment and allocates purchase stock separately. */
export function acceptQuote(d: DemoData, ref: string, now = 0): Shortage[] {
  const e = findEnquiry(d, ref)
  if (!e?.quotes.length) return []
  const short = b2bShortages(d, e.lines, e.event, now)
  if (short.length) return short
  const w = b2bWindow(e.event), b = blockedWindow(d, w)
  for (const l of e.lines) for (const [size, n] of Object.entries(l.sizes) as [Size, number][]) {
    if (!n) continue
    if (l.mode === 'rent') {
      unitsOf(d, l.productId, size).filter((u) => !unitClash(d, u, b.blockFrom, b.blockTo, now)).slice(0, n).forEach((u) => {
        const r: Reservation = { id: id(d, 'res-'), unitId: u.id, productId: l.productId, size, ...w, ...b, status: 'confirmed', ref }
        d.reservations.push(r); e.resIds.push(r.id)
      })
    } else {
      const h = { id: id(d, 'sh-'), productId: l.productId, size, qty: n, unitIds: [] as string[], status: 'hold' as const }
      d.stockHolds.push(h); e.stockHoldIds.push(h.id)
    }
  }
  const q = e.quotes.at(-1)!, net = q.total - q.deposit, first = Math.round(net * 0.4)
  q.status = 'accepted'; e.stage = 'accepted'
  e.milestones = [{ label: 'Confirmation, 40%', amount: first, status: 'due' }, { label: 'Balance before dispatch, 60%', amount: net - first, status: 'due' }, { label: 'Refundable deposit', amount: q.deposit, status: 'due' }].filter((m) => m.amount > 0) as Enquiry['milestones']
  const fit = e.lines.filter((l) => l.fitting)
  e.sessions = fit.map((l, i) => ({ label: product(d, l.productId).name, date: addDays(e.event.from, -9 + i), pieces: bulkQty(l), done: false }))
  b2bLog(d, e, 'Quotation accepted, garments reserved')
  notify(d, ref, partnerContact(e), `${ref} is confirmed. Your garments are reserved for ${dayMonth(w.from)} to ${dayMonth(w.to)}.`, ['WhatsApp', 'Email'])
  return []
}
export const B2B_FLOW: B2BStage[] = ['submitted', 'quoted', 'accepted', 'fittings', 'prepared', 'delivered', 'collected', 'inspected', 'reconciled']
export const B2B_LABEL: Record<B2BStage, string> = {
  draft: 'Draft', submitted: 'Enquiry submitted', quoted: 'Quotation issued', revision: 'Revision requested', accepted: 'Confirmed and reserved', fittings: 'Fittings completed', prepared: 'Garments prepared',
  delivered: 'Delivered to venue', collected: 'Rentals collected', inspected: 'Garments inspected', reconciled: 'Account reconciled',
}
export function payMilestone(d: DemoData, ref: string, i: number) {
  const e = findEnquiry(d, ref), m = e?.milestones[i]
  if (e && m && m.status === 'due') { m.status = 'paid'; b2bLog(d, e, `${m.label} received (simulated)`) }
}
export function advanceB2B(d: DemoData, ref: string): string | null {
  const e = findEnquiry(d, ref)
  if (!e) return 'Enquiry not found.'
  if (e.stage === 'submitted' || e.stage === 'revision') return 'Issue a quotation first.'
  if (e.stage === 'quoted') return 'The partner has not accepted the quotation yet.'
  const next = B2B_FLOW[B2B_FLOW.indexOf(e.stage) + 1]
  if (!next) return 'This project is reconciled.'
  if (next === 'delivered' && e.milestones.some((m) => m.status === 'due')) return 'All payment milestones must be received before dispatch.'
  const at: Partial<Record<B2BStage, string>> = { fittings: addDays(e.event.from, -6), prepared: addDays(e.event.from, -2), delivered: addDays(e.event.from, -1), collected: addDays(e.event.to, 1), inspected: addDays(e.event.to, 3), reconciled: addDays(e.event.to, 5) }
  moveClock(d, at[next]!)
  e.stage = next
  if (next === 'fittings') e.sessions.forEach((s) => (s.done = true))
  if (next === 'delivered') for (const h of d.stockHolds) if (e.stockHoldIds.includes(h.id) && h.status === 'hold') { h.status = 'converted'; d.stock[h.productId]![h.size]!.sold += h.qty }
  if (next === 'collected') for (const r of d.reservations) if (e.resIds.includes(r.id)) r.status = 'completed'
  b2bLog(d, e, B2B_LABEL[next])
  return null
}
export const b2bPaid = (e: Enquiry) => e.milestones.filter((m) => m.status === 'paid').reduce((s, m) => s + m.amount, 0)
export const b2bDue = (e: Enquiry) => e.milestones.filter((m) => m.status === 'due').reduce((s, m) => s + m.amount, 0)

/* ------------------------------------------------ admin figures ----------------------------------------------- */
export function metrics(d: DemoData) {
  const paid = d.orders.filter((o) => o.payment.status === 'paid')
  const rentals = paid.flatMap((o) => o.rentals), purchases = paid.flatMap((o) => (o.purchase ? [o.purchase] : []))
  const b2b = d.enquiries.filter((e) => e.milestones.some((m) => m.status === 'paid'))
  const rentalRevenue = rentals.reduce((s, r) => s + r.line.unitPrice + r.line.alterCharge, 0)
  const purchaseGross = purchases.reduce((s, p) => s + p.lines.reduce((t, l) => t + l.unitPrice * l.qty + l.alterCharge, 0), 0)
  const purchaseRefunded = purchases.flatMap((p) => p.requests).filter((r) => r.type === 'return' && r.stage === 'completed').reduce((s, r) => s + r.amount, 0)
  const depositsHeld = rentals.filter((r) => r.stage !== 'refunded').reduce((s, r) => s + r.deposit, 0) + b2b.filter((e) => e.stage !== 'reconciled').reduce((s, e) => s + e.milestones.filter((m) => m.label.includes('deposit') && m.status === 'paid').reduce((t, m) => t + m.amount, 0), 0)
  const inRefund = rentals.filter((r) => ['return_received', 'inspection', 'deduction_review', 'refund_approved', 'refund_processing'].includes(r.stage))
  const buyRefunds = purchases.flatMap((p) => p.requests).filter((r) => r.type === 'return' && r.stage !== 'completed')
  return {
    orders: d.orders.length, rentals: rentals.length, purchases: purchases.length, enquiries: d.enquiries.length, rentalRevenue, purchaseRevenue: purchaseGross - purchaseRefunded,
    b2bReceived: b2b.reduce((s, e) => s + e.milestones.filter((m) => m.status === 'paid' && !m.label.includes('deposit')).reduce((t, m) => t + m.amount, 0), 0),
    depositsHeld, pendingRefunds: inRefund.length + buyRefunds.length, pendingRefundValue: inRefund.reduce((s, r) => s + refundable(r), 0) + buyRefunds.reduce((s, r) => s + r.amount, 0),
    deductionsKept: rentals.filter((r) => r.stage === 'refunded').reduce((s, r) => s + deductionTotal(r), 0),
  }
}

/* ------------------------------------------------ bag helpers -------------------------------------------------- */
export function addLine(d: DemoData, l: Omit<CartLine, 'id'>): CartLine {
  const same = d.cart.find((x) => x.mode === l.mode && x.productId === l.productId && x.size === l.size && JSON.stringify(x.fit) === JSON.stringify(l.fit) && (l.mode === 'buy' || x.rental!.eventDate === l.rental!.eventDate))
  if (same) { if (l.mode === 'buy') same.qty += l.qty; else same.rental = l.rental; return same }
  const line = { ...l, id: id(d, 'line-') }
  d.cart.push(line)
  return line
}
export const planFromPrefs = (d: DemoData): RentalPlan => ({ eventDate: d.prefs.eventDate, duration: d.prefs.duration, fulfil: d.prefs.fulfil, atelierId: d.config.ateliers[0].id })
