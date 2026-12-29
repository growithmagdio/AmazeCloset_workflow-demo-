import { describe, expect, it } from 'vitest'
import { seedData, DEMO_EVENT, PRIYA, PRIYA_HOME } from '../src/lib/seed'
import * as E from '../src/lib/engine'
import type { CartLine, DemoData, Duration, Size } from '../src/lib/types'

const rent = (productId: string, size: Size, eventDate = DEMO_EVENT, duration: Duration = 3, over: Partial<CartLine> = {}): Omit<CartLine, 'id'> => ({ mode: 'rent', productId, size, qty: 1, fit: E.standardFit(), rental: { eventDate, duration, fulfil: 'delivery', atelierId: 'chennai' }, ...over })
const buy = (productId: string, size: Size, qty = 1, over: Partial<CartLine> = {}): Omit<CartLine, 'id'> => ({ mode: 'buy', productId, size, qty, fit: E.standardFit(), ...over })
const order = (d: DemoData, lines: Omit<CartLine, 'id'>[], now = 1000) => {
  lines.forEach((l) => E.addLine(d, l)); d.checkout.contact = PRIYA; d.checkout.address = PRIYA_HOME
  const issues = E.holdLines(d, d.cart, now)
  if (issues.length) throw new Error(issues[0].message)
  const r = E.pay(d, 'success', now); if (!r.ok) throw new Error(r.message)
  return r.order
}

describe('default rental demonstration (section 17)', () => {
  it('matches every figure in the brief', () => {
    const d = seedData(), o = order(d, [rent('zohra', 'M')]), r = o.rentals[0]
    expect(o.ref).toBe('AC-RENT-DEMO-001')
    expect([r.deliveryDate, r.plan.eventDate, r.returnDate]).toEqual(['2027-01-08', '2027-01-09', '2027-01-10'])
    expect(o.totals).toMatchObject({ rentSubtotal: 18500, deposits: 12000, delivery: 0, total: 30500 })
    E.setRentalStage(d, r, 'refunded')
    expect(r.refunded).toBe(12000)
  })
  it('prices 5 and 7 days', () => {
    const d = seedData(), p = E.product(d, 'zohra')
    expect([3, 5, 7].map((n) => E.rentPrice(p, n as Duration))).toEqual([18500, 24500, 29500])
  })
})

describe('default purchase demonstration (section 18)', () => {
  it('charges the demo price with no deposit', () => {
    const d = seedData(), before = E.buyCheck(d, 'zohra', 'M').qty, o = order(d, [buy('zohra', 'M')])
    expect(o.ref).toBe('AC-BUY-DEMO-001')
    expect(o.totals).toMatchObject({ buySubtotal: 125000, deposits: 0, delivery: 0, total: 125000 })
    expect(E.buyCheck(d, 'zohra', 'M').qty).toBe(before - 1)
  })
})

describe('inventory', () => {
  it('blocks a second booking of the last garment, including buffers', () => {
    const d = seedData()
    order(d, [rent('zohra', 'M')])
    expect(E.rentCheck(d, 'zohra', 'M', DEMO_EVENT, 3).ok).toBe(false)
    expect(E.rentCheck(d, 'zohra', 'M', '2027-01-13', 3).ok).toBe(false) // cleaning and preparation days
    const next = E.rentCheck(d, 'zohra', 'M', DEMO_EVENT, 3)
    expect(!next.ok && next.next && E.rentCheck(d, 'zohra', 'M', next.next, 3).ok).toBe(true)
  })
  it('will not let two bag lines claim one garment', () => {
    const d = seedData()
    E.addLine(d, rent('zohra', 'L')); d.cart.push({ ...d.cart[0], id: 'dup' })
    expect(E.holdLines(d, d.cart, 1)).toHaveLength(1)
    expect(d.reservations.some((r) => r.status === 'hold')).toBe(false)
  })
  it('stops overselling', () => {
    const d = seedData()
    E.addLine(d, buy('zohra', 'M', 9))
    expect(E.holdLines(d, d.cart, 1)[0].message).toContain('left in size M')
    expect(E.buyCheck(d, 'devraj', 'L').qty).toBe(0)
  })
  it('keeps a shared garment for its confirmed rental', () => {
    const d = seedData()
    const c = E.buyCheck(d, 'meher', 'M')
    expect(c.qty).toBe(0); expect(c.sharedHeldUntil).toBeTruthy()
    d.reservations = d.reservations.filter((r) => r.productId !== 'meher')
    expect(E.buyCheck(d, 'meher', 'M').qty).toBe(1)
    order(d, [buy('meher', 'M')])
    expect(d.units.find((u) => u.id === 'MEHER-M-1')!.status).toBe('sold')
  })
  it('adds alteration days to the preparation period', () => {
    const d = seedData()
    expect(E.rentCheck(d, 'zohra', 'L', '2027-01-02', 3, 0, 0).ok).toBe(true)
    expect(E.rentCheck(d, 'zohra', 'L', '2027-01-02', 3, 0, 4).ok).toBe(false)
  })
})

describe('payment', () => {
  it('fails, retries, and never creates a duplicate order', () => {
    const d = seedData(); E.addLine(d, rent('zohra', 'M')); d.checkout.contact = PRIYA
    E.holdLines(d, d.cart, 0)
    const n = d.orders.length, key = d.checkout.key
    expect(E.pay(d, 'failed', 1).ok).toBe(false)
    expect(E.pay(d, 'pending', 1).ok).toBe(false)
    expect(d.orders.length).toBe(n)
    expect(E.pay(d, 'success', 1).ok).toBe(true)
    d.checkout.key = key
    const again = E.pay(d, 'success', 1)
    expect(again.ok && again.repeated).toBe(true)
    expect(d.orders.length).toBe(n + 1)
  })
  it('refuses an expired hold and frees the garment', () => {
    const d = seedData(); E.addLine(d, rent('zohra', 'M'))
    E.holdLines(d, d.cart, 0)
    expect(E.rentCheck(d, 'zohra', 'M', DEMO_EVENT, 3, 1).ok).toBe(false)
    const r = E.pay(d, 'success', 11 * 60000)
    expect(!r.ok && r.code).toBe('expired')
    expect(E.rentCheck(d, 'zohra', 'M', DEMO_EVENT, 3, 11 * 60000).ok).toBe(true)
  })
})

describe('mixed order', () => {
  it('keeps deposits out of discounts and splits fulfilment', () => {
    const d = seedData(); d.config.purchaseDiscountPct = 10
    const o = order(d, [rent('zohra', 'M'), buy('ishaan', 'L'), buy('meenakshi', 'Free', 2)])
    expect(o.ref).toBe('AC-MIX-DEMO-001')
    expect(o.totals.discount).toBe(Math.round((18900 + 13600) * 0.1))
    expect(o.totals.deposits).toBe(12000)
    expect(o.totals.total).toBe(18500 + 32500 - 3250 + 12000)
    expect([o.rentals[0].ref, o.purchase!.ref]).toEqual(['AC-MIX-DEMO-001-R1', 'AC-MIX-DEMO-001-P1'])
  })
})

describe('returns', () => {
  it('takes late fees and documented deductions from the deposit only after review', () => {
    const d = seedData(), r = order(d, [rent('zohra', 'M')]).rentals[0]
    E.setRentalStage(d, r, 'delivered'); E.markLate(d, r.ref, 2); E.setRentalStage(d, r, 'deduction_review')
    expect(E.refundable(r)).toBe(7000)
    expect(E.advanceRental(d, r.ref)).toContain('not responded')
    E.respondDeduction(d, r.ref, true); E.setRentalStage(d, r, 'refunded')
    expect(r.refunded).toBe(7000)
  })
  it('exchanges only into stock, and refuses altered pieces', () => {
    const d = seedData(), o = order(d, [buy('ishaan', 'M'), buy('devraj', 'M', 1, { fit: { ...E.standardFit(), type: 'alteration', alterations: ['hem'] } })]), p = o.purchase!
    E.setPurchaseStage(d, p, 'delivered')
    expect(E.returnEligibility(d, p, 1).ok).toBe(false)
    expect(E.requestReturn(d, o.ref, 0, 'exchange', 'Size', 'L')).toBeNull()
    const before = E.buyCheck(d, 'ishaan', 'M').qty
    for (let i = 0; i < 5; i++) E.advanceRequest(d, p.requests[0].id)
    expect(p.requests[0].stage).toBe('completed')
    expect(E.buyCheck(d, 'ishaan', 'M').qty).toBe(before + 1)
  })
  it('asks staff to approve a custom fit before work starts', () => {
    const d = seedData(), r = order(d, [rent('raghav', 'L', '2027-02-10', 3, { fit: { ...E.standardFit(), type: 'custom', alterations: ['custom'] } })]).rentals[0]
    expect(r.customFit).toBe('pending'); expect(E.advanceRental(d, r.ref)).toContain('Approve')
    E.resolveCustomFit(d, r.ref, true); expect(E.advanceRental(d, r.ref)).toBeNull(); expect(r.stage).toBe('fitting')
  })
})

describe('B2B', () => {
  it('quotes, revises, reserves 20 pieces and reconciles', () => {
    const d = seedData()
    d.partner = { company: 'Demo Wedding Studio', contact: 'Lakshmi Demo', email: 'studio@example.com', phone: '98400 20001', category: 'Wedding planner', city: 'Chennai', wantsGst: false, gst: '' }
    d.b2bDraft.event = { ...d.b2bDraft.event, from: '2027-02-20', to: '2027-02-21' }
    const L = (productId: string, mode: 'rent' | 'buy', sizes: Partial<Record<Size, number>>) => ({ id: productId, productId, mode, sizes, note: '', fitting: true })
    d.b2bDraft.lines = [L('raghav', 'rent', { M: 2, L: 3 }), L('meher', 'rent', { S: 2, M: 2 }), L('noor', 'rent', { S: 2, M: 2 }), L('ishaan', 'buy', { M: 3, L: 2 }), L('tara', 'buy', { S: 1, M: 1 })]
    const e = E.submitEnquiry(d)!
    expect(e.ref).toBe('AC-B2B-DEMO-001')
    E.issueQuote(d, e.ref); const v1 = e.quotes[0].total
    E.requestRevision(d, e.ref, 'Better rate'); E.issueQuote(d, e.ref, 3)
    expect(e.quotes[1].total).toBeLessThan(v1)
    expect(E.acceptQuote(d, e.ref)).toEqual([])
    expect(e.resIds).toHaveLength(13)
    expect(E.b2bShortages(d, [L('raghav', 'rent', { L: 4 })], e.event)).toHaveLength(1)
    expect(E.advanceB2B(d, e.ref)).toBeNull(); expect(E.advanceB2B(d, e.ref)).toBeNull()
    expect(E.advanceB2B(d, e.ref)).toContain('milestones')
    e.milestones.forEach((_, i) => E.payMilestone(d, e.ref, i))
    for (let i = 0; i < 4; i++) expect(E.advanceB2B(d, e.ref)).toBeNull()
    expect(e.stage).toBe('reconciled')
  })
})

it('never counts deposits as revenue', () => {
  const d = seedData(), a = E.metrics(d)
  order(d, [rent('zohra', 'M')])
  const b = E.metrics(d)
  expect(b.rentalRevenue - a.rentalRevenue).toBe(18500)
  expect(b.depositsHeld - a.depositsHeld).toBe(12000)
})
it('PIN zones decide rental and purchase separately', () => {
  const d = seedData()
  expect(E.zoneFor(d, '600041')?.rent).toBe(true); expect(E.zoneFor(d, '110001')).toMatchObject({ rent: false, buy: true }); expect(E.zoneFor(d, '799001')).toBeNull()
})
