import type { CartLine, DemoData, Enquiry, FitType, RentalStage } from '@/lib/types'
import { DEMO_EVENT, PRIYA, PRIYA_HOME, seedData } from '@/lib/seed'
import {
  acceptQuote, addLine, advanceB2B, advanceRequest, bookAppointment, checkoutLines, holdLines, issueQuote, markLate, pay, payMilestone, releaseHold, requestReturn, requestRevision, resolveCustomFit,
  respondDeduction, setPurchaseStage, setRentalStage, standardFit, submitEnquiry,
} from '@/lib/engine'
import { DEMO_PARTNER } from '@/pages/B2B'

/** One prepared state of the demo. Always rebuilt from the original samples, so it never drifts. */
export interface Beat { label: string; path: string | ((d: DemoData) => string); setup?: (d: DemoData) => void; spot?: string }
export interface Scene { title: string; note: string; beats: Beat[] }
export interface Journey { id: string; title: string; blurb: string; image: string; pos?: string; scenes: Scene[] }

export function stateFor(b: Beat): { data: DemoData; path: string } {
  const data = seedData()
  b.setup?.(data)
  return { data, path: typeof b.path === 'function' ? b.path(data) : b.path }
}

/* ---- building blocks ---- */
const rentPrefs = (d: DemoData) => { Object.assign(d.prefs, { intent: 'rent', occasion: 'Wedding', audience: 'Bride', eventDate: DEMO_EVENT, size: 'M', pin: '600041', duration: 3, fulfil: 'delivery' }) }
const buyPrefs = (d: DemoData) => { Object.assign(d.prefs, { intent: 'buy', occasion: 'Wedding', audience: 'Bride', size: 'M', pin: '600041', category: '' }) }
const zohraRent = (d: DemoData, type: FitType = 'standard', over: Partial<CartLine> = {}) => addLine(d, {
  mode: 'rent', productId: 'zohra', size: 'M', qty: 1, rental: { eventDate: DEMO_EVENT, duration: 3, fulfil: 'delivery', atelierId: 'chennai' },
  fit: { ...standardFit(), type, alterations: type === 'custom' ? ['custom'] : type === 'alteration' ? ['hem'] : [], measurements: type === 'custom' ? { bust: '36', waist: '29', hip: '39', height: '66' } : {}, note: type === 'standard' ? '' : 'I will wear 3-inch heels' }, ...over,
})
const buyLine = (d: DemoData, productId: string, size: CartLine['size'] = 'Free', qty = 1) => addLine(d, { mode: 'buy', productId, size, qty, fit: standardFit() })
const guest = (d: DemoData) => { d.checkout.contact = { ...PRIYA }; d.checkout.address = { ...PRIYA_HOME }; d.checkout.accepted = true; d.prefs.pin = PRIYA_HOME.pin }
const hold = (d: DemoData) => { guest(d); const bad = holdLines(d, checkoutLines(d), Date.now()); if (bad.length) throw new Error(bad[0].message) }
const paid = (d: DemoData) => { hold(d); const r = pay(d, 'success', Date.now()); if (!r.ok) throw new Error(r.message); return r.order }
const rented = (d: DemoData, stage?: RentalStage, before?: (ref: string) => void) => { rentPrefs(d); zohraRent(d); const o = paid(d), r = o.rentals[0]; if (stage) { before?.(r.ref); setRentalStage(d, r, stage) } return r }
const bought = (d: DemoData, stage?: Parameters<typeof setPurchaseStage>[2]) => { buyPrefs(d); buyLine(d, 'zohra', 'M'); const o = paid(d); if (stage) setPurchaseStage(d, o.purchase!, stage); return o.purchase! }
const mixed = (d: DemoData) => { rentPrefs(d); zohraRent(d); buyLine(d, 'ishaan', 'L'); buyLine(d, 'meenakshi') }
const R = 'AC-RENT-DEMO-001', B = 'AC-BUY-DEMO-001', M = 'AC-MIX-DEMO-001', P = 'AC-B2B-DEMO-001'

const partner = (d: DemoData) => { d.partner = { ...DEMO_PARTNER } }
const event = (d: DemoData) => { partner(d); d.b2bDraft.event = { type: 'Luxury wedding', location: 'Mahabalipuram', from: '2027-02-20', to: '2027-02-21', count: 20, need: 'mixed', budget: '₹2,00,000 to ₹4,00,000', sizes: 'Mostly M and L. Two bridesmaids in S.', delivery: 'Deliver to venue', services: ['Fitting assistance'] } }
const collection = (d: DemoData) => {
  event(d)
  const L = (n: number, productId: string, mode: 'rent' | 'buy', sizes: Enquiry['lines'][number]['sizes'], note = '') => ({ id: `demo-${n}`, productId, mode, sizes, note, fitting: mode === 'rent' })
  d.b2bDraft.lines = [L(1, 'raghav', 'rent', { M: 2, L: 3 }, 'Groomsmen, matching stoles'), L(2, 'meher', 'rent', { S: 2, M: 2 }, 'Sangeet performers'), L(3, 'noor', 'rent', { S: 2, M: 2 }, 'Family of the bride'), L(4, 'ishaan', 'buy', { M: 3, L: 2 }, 'Mehendi hosts'), L(5, 'tara', 'buy', { S: 1, M: 1 }, 'Haldi')]
}
const project = (d: DemoData, to: 'submitted' | 'v1' | 'revision' | 'v2' | 'accepted' | 'prepared' | 'delivered' | 'collected' | 'reconciled') => {
  collection(d); submitEnquiry(d)
  const e = d.enquiries[0], order = ['submitted', 'v1', 'revision', 'v2', 'accepted', 'prepared', 'delivered', 'collected', 'reconciled'], n = order.indexOf(to)
  if (n >= 1) issueQuote(d, P)
  if (n >= 2) requestRevision(d, P, 'Could you improve the rate on the sherwanis and confirm fittings a week before?')
  if (n >= 3) issueQuote(d, P, 3, 'Rate improved by a further 3%. Fittings held from 11 February.')
  if (n >= 4) { const s = acceptQuote(d, P); if (s.length) throw new Error('B2B sample is short of stock') }
  if (n >= 5) { payMilestone(d, P, 0); advanceB2B(d, P); advanceB2B(d, P) }
  if (n >= 6) { payMilestone(d, P, 1); payMilestone(d, P, 2); advanceB2B(d, P) }
  if (n >= 7) advanceB2B(d, P)
  if (n >= 8) { e.deductions.push({ label: 'Dupatta border repair', amount: 1800, evidence: 'Noted at inspection (demo)' }); advanceB2B(d, P); advanceB2B(d, P) }
}
const appointment = (d: DemoData) => { rentPrefs(d); zohraRent(d); guest(d); bookAppointment(d, { kind: 'atelier', atelierId: 'chennai', date: '2027-01-02', slot: '4:00 pm', subject: 'Zohra Burgundy Velvet Lehenga', contact: { ...PRIYA }, notes: 'Hem check with heels' }) }
const returnDone = (d: DemoData, type: 'return' | 'exchange', steps: number) => { const p = bought(d, 'delivered'); requestReturn(d, p.ref, 0, type, 'The size is not right', type === 'exchange' ? 'L' : undefined); for (let i = 0; i < steps; i++) advanceRequest(d, p.requests[0].id) }

const line0 = (d: DemoData) => d.cart[0].id
const pdpZohra = '/p/zohra-burgundy-velvet-lehenga'

export const JOURNEYS: Journey[] = [
  {
    id: 'rental', title: 'Rental journey', blurb: 'From the first visit to the deposit coming back.', image: 'images/zohra-front.webp', pos: '50% 18%', scenes: [
      { title: 'Discover AmazeCloset', note: 'The first choice is simple: rent, buy, or get help choosing. Nobody is asked to register.', beats: [{ label: 'Arrive', path: '/' }, { label: 'Two ways to dress', path: '/', spot: 'ways' }] },
      { title: 'Personalize the occasion', note: 'Occasion, size, date and PIN code in under a minute. Every question can be skipped.', beats: [{ label: 'Occasion', path: '/find?step=0', setup: rentPrefs }, { label: 'Date and delivery', path: '/find?step=2', setup: rentPrefs }] },
      { title: 'Available rental collection', note: 'Only pieces that are free for the whole rental, with preparation and cleaning days already counted.', beats: [{ label: 'Free for 9 January', path: '/shop?mode=rent&occ=Wedding&free=1', setup: rentPrefs, spot: 'dates' }, { label: 'Matches', path: '/find?results=1', setup: rentPrefs, spot: 'results' }] },
      { title: 'Explore product details', note: 'Price, deposit and dates sit together. The calendar is for this size, not for the design in general.', beats: [{ label: 'The piece', path: pdpZohra + '?mode=rent', setup: rentPrefs }, { label: 'Dates', path: pdpZohra + '?mode=rent', setup: rentPrefs, spot: 'calendar' }] },
      { title: 'Confirm size and fitting', note: 'Standard size confirms at once. A custom fit is clearly marked as needing a tailor’s confirmation.', beats: [{ label: 'Standard size', path: (d) => `/reserve/${line0(d)}`, setup: (d) => { rentPrefs(d); zohraRent(d) } }] },
      { title: 'Select rental duration and fulfilment', note: 'Three, five or seven days. Delivery, event and return are drawn as one line.', beats: [{ label: '3 days', path: (d) => `/reserve/${line0(d)}?step=2`, setup: (d) => { rentPrefs(d); zohraRent(d) } }] },
      { title: 'Review rental and checkout', note: 'Guest checkout. ₹18,500 to rent, ₹12,000 refundable, ₹30,500 to pay, with the terms shown before payment.', beats: [{ label: 'Details', path: '/checkout', setup: (d) => { rentPrefs(d); zohraRent(d); guest(d) } }, { label: 'Terms', path: '/checkout', setup: (d) => { rentPrefs(d); zohraRent(d); guest(d) }, spot: 'terms' }] },
      { title: 'Payment and reservation confirmation', note: 'The lehenga is held while the customer pays. The payment is simulated. Try Pay yourself.', beats: [{ label: 'Payment', path: '/pay', setup: (d) => { rentPrefs(d); zohraRent(d); hold(d) } }, { label: 'Confirmed', path: `/confirmed/${R}`, setup: (d) => void rented(d) }] },
      { title: 'Track the rental', note: 'The next action is always at the top, so the customer never has to interpret a status.', beats: [{ label: 'Ready for dispatch', path: `/rental/${R}`, setup: (d) => void rented(d, 'ready') }, { label: 'With the customer', path: `/rental/${R}`, setup: (d) => void rented(d, 'delivered') }, { label: 'Return booked', path: `/rental/${R}`, setup: (d) => void rented(d, 'return_scheduled') }] },
      { title: 'Return and deposit refund', note: 'We inspect first, then release the deposit. Here the garment is clear, so the full ₹12,000 goes back.', beats: [{ label: 'How to return', path: `/rental/${R}/return`, setup: (d) => void rented(d, 'return_scheduled') }, { label: 'Inspection', path: `/rental/${R}/return`, setup: (d) => void rented(d, 'inspection'), spot: 'refund-track' }, { label: '₹12,000 refunded', path: `/rental/${R}/return`, setup: (d) => void rented(d, 'refunded') }] },
    ],
  },
  {
    id: 'purchase', title: 'Direct purchase journey', blurb: 'No dates, no deposit. Choose it, fit it, keep it.', image: 'images/tara-front.webp', pos: '50% 15%', scenes: [
      { title: 'Discover', note: 'Choosing Buy changes what the site shows first. Rental questions disappear.', beats: [{ label: 'Buy an outfit', path: '/', setup: buyPrefs, spot: 'ways' }] },
      { title: 'Personalize shopping preferences', note: 'Occasion, size and budget. The event date is optional and only checks the delivery.', beats: [{ label: 'About you', path: '/find?step=1', setup: buyPrefs }, { label: 'Budget', path: '/find?step=3', setup: buyPrefs }] },
      { title: 'Browse purchase collection', note: 'Selling prices and stock for each size. Demo prices are labelled as demo prices.', beats: [{ label: 'In stock', path: '/shop?mode=buy&occ=Wedding&free=1', setup: buyPrefs }] },
      { title: 'Product details', note: 'The same product page in Buy mode. The deposit and the return date are gone.', beats: [{ label: 'Buy mode', path: pdpZohra + '?mode=buy', setup: buyPrefs }, { label: 'Price, size and stock', path: pdpZohra + '?mode=buy', setup: buyPrefs, spot: 'switch' }] },
      { title: 'Fit and customization', note: 'Tailoring shows its price, the extra days and its effect on returns before anyone commits.', beats: [{ label: 'Tailoring', path: pdpZohra + '?mode=buy&tailor=1', setup: buyPrefs, spot: 'fit' }] },
      { title: 'Shopping bag', note: 'Edit, remove or move to the wishlist. Several purchases can share one bag.', beats: [{ label: 'One lehenga', path: '/bag', setup: (d) => { buyPrefs(d); buyLine(d, 'zohra', 'M') } }, { label: 'With jewellery', path: '/bag', setup: (d) => { buyPrefs(d); buyLine(d, 'zohra', 'M'); buyLine(d, 'meenakshi'); buyLine(d, 'laila') } }] },
      { title: 'Guest checkout', note: '₹1,25,000 and nothing else. No refundable deposit appears anywhere.', beats: [{ label: 'Details', path: '/checkout', setup: (d) => { buyPrefs(d); buyLine(d, 'zohra', 'M'); guest(d) } }] },
      { title: 'Simulated payment and confirmation', note: 'One reference, one receipt, one expected delivery date.', beats: [{ label: 'Payment', path: '/pay', setup: (d) => { buyPrefs(d); buyLine(d, 'zohra', 'M'); hold(d) } }, { label: 'Confirmed', path: `/confirmed/${B}`, setup: (d) => void bought(d) }] },
      { title: 'Purchase order tracking', note: 'Quality check, packing, shipping and delivery, with the invoice one tap away.', beats: [{ label: 'Packed', path: `/order/${B}`, setup: (d) => void bought(d, 'packed') }, { label: 'Out for delivery', path: `/order/${B}`, setup: (d) => void bought(d, 'out') }, { label: 'Delivered', path: `/order/${B}`, setup: (d) => void bought(d, 'delivered') }] },
      { title: 'Post-purchase experience', note: 'The piece belongs to the customer. A return or an exchange happens only if they ask for one.', beats: [{ label: 'Options after delivery', path: `/order/${B}`, setup: (d) => void bought(d, 'delivered') }, { label: 'Size exchange', path: `/order/${B}`, setup: (d) => returnDone(d, 'exchange', 2), spot: 'request' }, { label: 'Order history', path: '/account?tab=Purchases', setup: (d) => void bought(d, 'delivered') }] },
    ],
  },
  {
    id: 'b2b', title: 'B2B partner journey', blurb: 'Twenty garments for a luxury wedding, on one quotation.', image: 'images/entourage.webp', pos: '55% 50%', scenes: [
      { title: 'Partner discovery', note: 'A separate entrance for planners, studios and productions. Commercial terms are marked as subject to approval.', beats: [{ label: 'Partner portal', path: '/b2b' }] },
      { title: 'Partner registration', note: 'Six fields. GST details are requested only if the partner wants GST invoices.', beats: [{ label: 'Demo Wedding Studio', path: '/b2b/register', setup: partner }] },
      { title: 'Event requirements', note: 'A two-day wedding, 20 garments, part rental and part purchase.', beats: [{ label: 'The event', path: '/b2b/event', setup: event }] },
      { title: 'Bulk catalogue selection', note: 'Quantities by size, checked against real units for the event dates. Notes and fittings are set per look.', beats: [{ label: '20 garments', path: '/b2b/collection', setup: collection }] },
      { title: 'Request quotation', note: 'The live estimate is clearly preliminary. Submitting creates a reference and an enquiry summary.', beats: [{ label: 'Estimate', path: '/b2b/collection', setup: collection, spot: 'estimate' }, { label: 'Submitted', path: `/b2b/project/${P}`, setup: (d) => project(d, 'submitted') }] },
      { title: 'Quotation and approval', note: 'The partner can accept, or ask for changes and compare versions.', beats: [{ label: 'Version 1', path: `/b2b/project/${P}`, setup: (d) => project(d, 'v1') }, { label: 'Changes requested', path: `/b2b/project/${P}`, setup: (d) => project(d, 'revision') }, { label: 'Version 2', path: `/b2b/project/${P}`, setup: (d) => project(d, 'v2') }] },
      { title: 'Booking coordination', note: 'Acceptance reserves 13 named rental units and sets aside 7 purchase pieces from separate stock.', beats: [{ label: 'Garments allocated', path: `/b2b/project/${P}`, setup: (d) => project(d, 'accepted') }, { label: 'Fitting sessions', path: `/b2b/project/${P}`, setup: (d) => project(d, 'accepted'), spot: 'sessions' }] },
      { title: 'Payment and fulfilment', note: 'Milestones must be received before anything leaves the atelier.', beats: [{ label: 'Balance due', path: `/b2b/project/${P}`, setup: (d) => project(d, 'prepared'), spot: 'milestones' }, { label: 'Delivered to venue', path: `/b2b/project/${P}`, setup: (d) => project(d, 'delivered') }] },
      { title: 'Returns and reconciliation', note: 'Only rented garments return. One documented repair is taken from the deposit.', beats: [{ label: 'Collected', path: `/b2b/project/${P}`, setup: (d) => project(d, 'collected'), spot: 'reconcile' }, { label: 'Reconciled', path: `/b2b/project/${P}`, setup: (d) => project(d, 'reconciled'), spot: 'reconcile' }] },
      { title: 'Partner dashboard', note: 'Enquiries, orders, deliveries and invoices in one place, with a one-tap repeat booking.', beats: [{ label: 'Dashboard', path: '/b2b/dashboard', setup: (d) => project(d, 'reconciled') }] },
    ],
  },
  {
    id: 'mixed', title: 'Mixed rent and buy journey', blurb: 'Rent the lehenga, buy the jhumkas, pay once.', image: 'images/kavya-front.webp', pos: '50% 20%', scenes: [
      { title: 'One product, two choices', note: 'Switch between Rent and Buy. The page changes at once and keeps the size.', beats: [{ label: 'Rent', path: pdpZohra + '?mode=rent', setup: rentPrefs, spot: 'switch' }, { label: 'Buy', path: pdpZohra + '?mode=buy', setup: rentPrefs, spot: 'switch' }] },
      { title: 'Compare rent and buy', note: 'Not sure yet? Both prices are shown side by side for every match.', beats: [{ label: 'Side by side', path: '/find?results=1', setup: (d) => { rentPrefs(d); d.prefs.intent = 'unsure'; d.prefs.occasion = ''; d.prefs.size = ''; d.prefs.audience = 'Wedding Guest' }, spot: 'results' }] },
      { title: 'One bag, two sections', note: 'Items to rent and items to buy are kept apart, each with the details that matter.', beats: [{ label: 'Mixed bag', path: '/bag', setup: mixed }] },
      { title: 'One checkout', note: 'The deposit applies to the lehenga only. Discounts, if any, never touch deposits.', beats: [{ label: 'Details', path: '/checkout', setup: (d) => { mixed(d); guest(d) } }, { label: 'Totals', path: '/checkout', setup: (d) => { mixed(d); guest(d) }, spot: 'summary' }] },
      { title: 'One payment', note: 'Stock and dates are checked again before the payment is confirmed.', beats: [{ label: 'Payment', path: '/pay', setup: (d) => { mixed(d); hold(d) } }, { label: 'Confirmed', path: `/confirmed/${M}`, setup: (d) => { mixed(d); paid(d) } }] },
      { title: 'Two timelines', note: 'The rental and the purchase travel separately, so each has its own tracking.', beats: [{ label: 'The rental', path: `/rental/${M}-R1`, setup: (d) => { mixed(d); setRentalStage(d, paid(d).rentals[0], 'qc') } }, { label: 'The purchase', path: `/order/${M}-P1`, setup: (d) => { mixed(d); setPurchaseStage(d, paid(d).purchase!, 'shipped') } }, { label: 'Both in my orders', path: '/orders', setup: (d) => { mixed(d); setPurchaseStage(d, paid(d).purchase!, 'shipped') } }] },
    ],
  },
  {
    id: 'fitting', title: 'Fitting and styling journey', blurb: 'Help when it is wanted, never in the way.', image: 'images/atelier-fitting.webp', pos: '50% 50%', scenes: [
      { title: 'Ways to get the fit right', note: 'Five levels of help, all optional.', beats: [{ label: 'Options', path: '/fitting' }] },
      { title: 'Size guide and measurements', note: 'Saved measurements stay in the browser and fill in later forms.', beats: [{ label: 'Size guide', path: '/fitting', spot: 'size-guide', setup: (d) => { d.account.measurements = { bust: '36', waist: '29', hip: '39', height: '66' } } }] },
      { title: 'Small alterations', note: 'Reversible on rentals. The price and the extra days are shown as they are chosen.', beats: [{ label: 'Hem length', path: (d) => `/reserve/${line0(d)}`, setup: (d) => { rentPrefs(d); zohraRent(d, 'alteration') }, spot: 'fit' }] },
      { title: 'Custom fit request', note: 'The booking is confirmed in the standard size while a tailor reviews the custom request.', beats: [{ label: 'Request', path: (d) => `/reserve/${line0(d)}`, setup: (d) => { rentPrefs(d); zohraRent(d, 'custom', { size: 'M', rental: { eventDate: '2027-01-16', duration: 3, fulfil: 'pickup', atelierId: 'chennai' } }) }, spot: 'fit' }, { label: 'Awaiting tailor', path: `/rental/${R}`, setup: (d) => customFit(d, false) }, { label: 'Confirmed by tailor', path: `/rental/${R}`, setup: (d) => customFit(d, true) }] },
      { title: 'Book an appointment', note: 'Atelier, video or styling. Taken slots cannot be chosen, and Tuesdays are closed.', beats: [{ label: 'Choose a time', path: '/book-fitting?for=zohra', setup: (d) => { rentPrefs(d); guest(d) } }] },
      { title: 'Appointment confirmed', note: 'One button returns the customer to the exact place they left.', beats: [{ label: 'Confirmation', path: (d) => `/book-fitting?booked=AC-FIT-DEMO-001&for=zohra&back=${encodeURIComponent(`/reserve/${line0(d)}`)}`, setup: appointment }, { label: 'Back to the reservation', path: (d) => `/reserve/${line0(d)}`, setup: appointment }] },
    ],
  },
  {
    id: 'admin', title: 'Admin operations demo', blurb: 'The atelier’s side of everything a customer sees.', image: 'images/atelier-rail.webp', pos: '80% 50%', scenes: [
      { title: 'Dashboard', note: 'Deposits are held apart and never counted as revenue.', beats: [{ label: 'Figures', path: '/admin', setup: (d) => { rented(d) } }, { label: 'Needs attention', path: '/admin', setup: (d) => { customFit(d, false); project(d, 'submitted') }, spot: 'todo' }] },
      { title: 'Orders', note: 'Rentals, purchases and mixed orders in one list.', beats: [{ label: 'All orders', path: '/admin/orders', setup: (d) => { mixed(d); paid(d) } }] },
      { title: 'Rental calendar', note: 'Every garment by day: reserved, preparation, cleaning, maintenance and temporary holds.', beats: [{ label: 'Zohra units', path: '/admin/inventory', setup: (d) => { rented(d) } }] },
      { title: 'Catalogue', note: 'Change a price, a type or the stock, and the shop follows.', beats: [{ label: 'Pieces', path: '/admin/catalogue' }] },
      { title: 'Fulfilment', note: 'One button moves a piece to its next stage. The customer’s page updates with it.', beats: [{ label: 'In progress', path: '/admin/fulfilment', setup: (d) => { rented(d) } }] },
      { title: 'Inspection and refunds', note: 'A deduction needs a reason, an amount and evidence before the customer sees it.', beats: [{ label: 'Returned garments', path: '/admin/refunds', setup: (d) => void rented(d, 'inspection') }] },
      { title: 'B2B quotations', note: 'Prepare, revise and issue. The partner sees each version.', beats: [{ label: 'Revision requested', path: '/admin/b2b', setup: (d) => project(d, 'revision') }] },
      { title: 'Configuration', note: 'Buffers, PIN codes, prices and policies. Each one changes the customer’s journey.', beats: [{ label: 'Clock and buffers', path: '/admin/settings' }, { label: 'Policies', path: '/admin/settings', spot: 'policies' }] },
    ],
  },
]
function customFit(d: DemoData, ok: boolean) {
  rentPrefs(d); zohraRent(d, 'custom', { rental: { eventDate: '2027-01-16', duration: 3, fulfil: 'pickup', atelierId: 'chennai' } })
  const r = paid(d).rentals[0]; if (ok) resolveCustomFit(d, r.ref, true)
}
const late = (d: DemoData, stage: RentalStage) => { const r = rented(d, 'return_scheduled'); markLate(d, r.ref, 2); setRentalStage(d, r, stage === 'refunded' ? 'deduction_review' : stage); if (stage === 'refunded') { respondDeduction(d, r.ref, true); setRentalStage(d, r, 'refunded') } }

export const SCENARIOS: Journey[] = ([
  ['success-rental', 'Successful rental', 'A standard-size booking from payment to confirmation.', [{ label: 'Payment', path: '/pay', setup: (d) => { rentPrefs(d); zohraRent(d); hold(d) } }, { label: 'Confirmed', path: `/confirmed/${R}`, setup: (d) => void rented(d) }]],
  ['success-purchase', 'Successful purchase', 'A direct purchase with no deposit.', [{ label: 'Payment', path: '/pay', setup: (d) => { buyPrefs(d); buyLine(d, 'zohra', 'M'); hold(d) } }, { label: 'Confirmed', path: `/confirmed/${B}`, setup: (d) => void bought(d) }]],
  ['mixed-checkout', 'Mixed rental and purchase checkout', 'One bag and one payment, with separate deliveries.', [{ label: 'Bag', path: '/bag', setup: mixed }, { label: 'Checkout', path: '/checkout', setup: (d) => { mixed(d); guest(d) }, spot: 'summary' }, { label: 'Confirmed', path: `/confirmed/${M}`, setup: (d) => { mixed(d); paid(d) } }]],
  ['b2b-enquiry', 'Successful B2B enquiry', 'Twenty garments submitted for a quotation.', [{ label: 'Collection', path: '/b2b/collection', setup: collection }, { label: 'Submitted', path: `/b2b/project/${P}`, setup: (d) => project(d, 'submitted') }]],
  ['dates-taken', 'Unavailable rental dates', 'Size S is reserved for 9 January. The page offers the next free date.', [{ label: 'Reserved', path: pdpZohra + '?mode=rent', setup: (d) => { rentPrefs(d); d.prefs.size = 'S' }, spot: 'timeline' }]],
  ['out-of-stock', 'Out-of-stock purchase sizes', 'Sizes in stock are offered instead. A garment promised to a rental is never sold.', [{ label: 'Tuxedo in L', path: '/p/devraj-midnight-velvet-tuxedo?mode=buy', setup: (d) => { buyPrefs(d); d.prefs.size = 'L' }, spot: 'switch' }, { label: 'Promised to a rental', path: '/p/meher-emerald-velvet-anarkali?mode=buy', setup: buyPrefs, spot: 'switch' }]],
  ['custom-fit', 'Custom fitting request', 'Booked in a standard size, with the custom fit marked as a request.', [{ label: 'Awaiting tailor', path: `/rental/${R}`, setup: (d) => customFit(d, false) }, { label: 'Admin decision', path: '/admin/fulfilment', setup: (d) => customFit(d, false) }, { label: 'Confirmed', path: `/rental/${R}`, setup: (d) => customFit(d, true) }]],
  ['payment-failure', 'Payment failure and recovery', 'Failed, pending and expired payments each have a clear way forward.', [{ label: 'Failed', path: '/pay', setup: (d) => { rentPrefs(d); zohraRent(d); hold(d); pay(d, 'failed', Date.now()) } }, { label: 'Pending', path: '/pay', setup: (d) => { rentPrefs(d); zohraRent(d); hold(d); pay(d, 'pending', Date.now()) } }, { label: 'Hold expired', path: '/pay', setup: (d) => { rentPrefs(d); zohraRent(d); hold(d); releaseHold(d); d.checkout.status = 'expired' } }, { label: 'Recovered', path: `/confirmed/${R}`, setup: (d) => { rentPrefs(d); zohraRent(d); hold(d); pay(d, 'failed', Date.now()); pay(d, 'success', Date.now()) } }]],
  ['late-return', 'Late rental return', 'Two days late. The fee is shown and agreed before it is taken.', [{ label: 'Late', path: `/rental/${R}`, setup: (d) => late(d, 'return_collected') }, { label: 'Customer reviews', path: `/rental/${R}/return`, setup: (d) => late(d, 'deduction_review'), spot: 'deduction' }, { label: '₹7,000 refunded', path: `/rental/${R}/return`, setup: (d) => late(d, 'refunded') }]],
  ['deposit-refund', 'Deposit refund', 'Inspection, approval and refund.', [{ label: 'Inspection', path: `/rental/${R}/return`, setup: (d) => void rented(d, 'inspection'), spot: 'refund-track' }, { label: 'Approved', path: `/rental/${R}/return`, setup: (d) => void rented(d, 'refund_approved'), spot: 'refund-track' }, { label: 'Refunded', path: `/rental/${R}/return`, setup: (d) => void rented(d, 'refunded') }]],
  ['purchase-return', 'Purchase return or exchange', 'Requested by the customer, within the policy.', [{ label: 'Return requested', path: `/order/${B}`, setup: (d) => returnDone(d, 'return', 0), spot: 'request' }, { label: 'Refund completed', path: `/order/${B}`, setup: (d) => returnDone(d, 'return', 5), spot: 'request' }, { label: 'Exchange for size L', path: `/order/${B}`, setup: (d) => returnDone(d, 'exchange', 4), spot: 'request' }]],
  ['quote-revision', 'B2B quotation revision', 'The partner asks for a better rate and receives version 2.', [{ label: 'Requested', path: `/b2b/project/${P}`, setup: (d) => project(d, 'revision') }, { label: 'Admin revises', path: '/admin/b2b', setup: (d) => project(d, 'revision') }, { label: 'Version 2', path: `/b2b/project/${P}`, setup: (d) => project(d, 'v2') }]],
] as [string, string, string, Beat[]][]).map(([id, title, blurb, beats]) => ({ id, title, blurb, image: '', scenes: [{ title, note: blurb, beats }] }))
