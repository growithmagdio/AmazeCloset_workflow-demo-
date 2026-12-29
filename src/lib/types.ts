/* Data model for the AmazeCloset demo. Dates are ISO strings (YYYY-MM-DD) read from the demo clock. */
export type Mode = 'rent' | 'buy'
export type Commerce = 'rent' | 'buy' | 'both'
export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'Free'
export type Duration = 3 | 5 | 7
export type Dept = 'Womenswear' | 'Menswear' | 'Jewellery'
export type Audience = 'Bride' | 'Groom' | 'Wedding Guest'
export type Lang = 'en' | 'hi' | 'ta'

export interface Photo { src: string; alt: string; view: string; pos?: string }

export interface Product {
  id: string
  slug: string
  name: string
  line: string
  description: string
  craft: string
  dept: Dept
  audience: Audience[]
  category: string
  occasions: string[]
  fabric: string
  material: string
  colour: string
  colourHex: string
  images: Photo[]
  commerce: Commerce
  rent: Record<Duration, number>
  deposit: number
  buyPrice: number
  /** true until the client confirms the selling price */
  buyPriceIsDemo: boolean
  retail: number
  sizes: Size[]
  includes: string[]
  care: string
  alterations: string[]
  isNew: boolean
  rank: number
  returnable: boolean
}

/* ---------- inventory ---------- */
export interface Block { from: string; to: string; reason: 'Maintenance' | 'Cleaning' | 'Alteration' }
export interface GarmentUnit {
  id: string
  productId: string
  size: Size
  status: 'active' | 'retired' | 'sold'
  /** one physical piece that may also be sold */
  alsoForSale: boolean
  blocks: Block[]
}
export interface Reservation {
  id: string
  unitId: string
  productId: string
  size: Size
  from: string
  to: string
  blockFrom: string
  blockTo: string
  status: 'hold' | 'confirmed' | 'completed' | 'released'
  expiresAt?: number
  ref?: string
}
export interface Stock { onHand: number; sold: number }
export interface StockHold {
  id: string
  productId: string
  size: Size
  qty: number
  unitIds: string[]
  status: 'hold' | 'released' | 'converted'
  expiresAt?: number
}

/* ---------- shopping ---------- */
export type FitType = 'standard' | 'alteration' | 'custom'
export interface Fit {
  type: FitType
  alterations: string[]
  measurements: Record<string, string>
  note: string
}
export type Fulfil = 'delivery' | 'pickup'
export interface RentalPlan {
  eventDate: string
  duration: Duration
  fulfil: Fulfil
  atelierId: string
}
export interface CartLine {
  id: string
  mode: Mode
  productId: string
  size: Size
  qty: number
  fit: Fit
  rental?: RentalPlan
}
export interface Prefs {
  intent: Mode | 'unsure' | null
  occasion: string
  audience: string
  eventDate: string
  size: Size | ''
  pin: string
  fulfil: Fulfil
  budget: number
  colour: string
  duration: Duration
  category: string
}
export interface Contact { name: string; phone: string; email: string }
export interface Address { line1: string; area: string; city: string; pin: string }
export type PayMethod = 'upi' | 'credit' | 'debit' | 'netbanking'
export type PayOutcome = 'success' | 'failed' | 'pending'
export interface Checkout {
  key: string
  only: string[] | null
  contact: Contact
  address: Address
  buyFulfil: 'standard' | 'express'
  accepted: boolean
  method: PayMethod
  status: 'idle' | 'failed' | 'pending' | 'expired'
  attempts: number
  hold: { expiresAt: number; resIds: string[]; stockHoldIds: string[]; byLine: Record<string, string> } | null
}

/* ---------- orders ---------- */
export type RentalStage =
  | 'confirmed' | 'fitting' | 'alterations' | 'qc' | 'ready' | 'delivered'
  | 'return_scheduled' | 'return_collected' | 'return_received' | 'inspection'
  | 'deduction_review' | 'refund_approved' | 'refund_processing' | 'refunded'
export type PurchaseStage = 'confirmed' | 'alterations' | 'qc' | 'packed' | 'shipped' | 'out' | 'delivered'
export interface Log<T> { stage: T; at: string }
export interface Deduction { label: string; amount: number; evidence: string }

export interface OrderLine {
  productId: string
  name: string
  image: string
  size: Size
  qty: number
  unitPrice: number
  fit: Fit
  alterCharge: number
}
export interface Rental {
  ref: string
  orderRef: string
  line: OrderLine
  plan: RentalPlan
  deliveryDate: string
  returnDate: string
  deposit: number
  resId: string
  unitId: string
  stage: RentalStage
  log: Log<RentalStage>[]
  customFit: 'none' | 'pending' | 'approved'
  returnMode: 'collection' | 'dropoff' | ''
  returnSlot: string
  lateDays: number
  deductions: Deduction[]
  inspectionNote: string
  deductionAccepted: boolean
  refunded: number
}
export interface ReturnRequest {
  id: string
  orderRef: string
  productId: string
  name: string
  size: Size
  type: 'return' | 'exchange'
  newSize?: Size
  reason: string
  amount: number
  stage: 'requested' | 'approved' | 'pickup' | 'received' | 'processing' | 'completed'
  log: Log<string>[]
}
export interface Purchase {
  ref: string
  orderRef: string
  lines: OrderLine[]
  stage: PurchaseStage
  log: Log<PurchaseStage>[]
  eta: string
  express: boolean
  requests: ReturnRequest[]
}
export interface Totals {
  rentSubtotal: number
  buySubtotal: number
  alterations: number
  deposits: number
  delivery: number
  discount: number
  taxIncluded: number
  taxAdded: number
  total: number
}
export interface Payment { method: PayMethod | 'invoice'; amount: number; status: 'paid' | 'pending'; attempts: number; txn: string }
export interface Order {
  ref: string
  key: string
  kind: 'rental' | 'purchase' | 'mixed'
  owner: 'session' | 'sample'
  createdAt: string
  contact: Contact
  address: Address
  payment: Payment
  totals: Totals
  rentals: Rental[]
  purchase: Purchase | null
}

export interface Appointment {
  ref: string
  kind: 'atelier' | 'virtual' | 'styling'
  atelierId: string
  date: string
  slot: string
  subject: string
  contact: Contact
  notes: string
  status: 'requested' | 'confirmed' | 'completed' | 'cancelled'
  owner: 'session' | 'sample'
}
export interface Ticket { ref: string; topic: string; message: string; status: 'open' | 'answered'; at: string; about: string }
export interface Note { id: string; channel: 'WhatsApp' | 'SMS' | 'Email'; to: string; body: string; at: string; ref: string }
export interface Review { productId: string; rating: number; text: string; name: string; at: string; mode: Mode }
export interface Account { created: boolean; name: string; phone: string; email: string; sizes: { women: Size | ''; men: Size | '' }; measurements: Record<string, string> }

/* ---------- B2B ---------- */
export interface Partner { company: string; contact: string; email: string; phone: string; category: string; city: string; wantsGst: boolean; gst: string }
export interface B2BEvent { type: string; location: string; from: string; to: string; count: number; need: 'rent' | 'buy' | 'mixed'; budget: string; sizes: string; delivery: string; services: string[] }
export interface BulkLine { id: string; productId: string; mode: Mode; sizes: Partial<Record<Size, number>>; note: string; fitting: boolean }
export interface QuoteLine { productId: string; mode: Mode; qty: number; unit: number; gross: number; discountPct: number; net: number; deposit: number }
export interface Quote {
  version: number
  status: 'issued' | 'revision_requested' | 'superseded' | 'accepted'
  lines: QuoteLine[]
  rentNet: number
  buyNet: number
  fitting: number
  logistics: number
  tax: number
  deposit: number
  total: number
  terms: string
  validUntil: string
  note: string
}
export interface Milestone { label: string; amount: number; status: 'due' | 'paid' }
export type B2BStage = 'draft' | 'submitted' | 'quoted' | 'revision' | 'accepted' | 'fittings' | 'prepared' | 'delivered' | 'collected' | 'inspected' | 'reconciled'
export interface Enquiry {
  ref: string
  partner: Partner
  event: B2BEvent
  lines: BulkLine[]
  stage: B2BStage
  quotes: Quote[]
  revisionNote: string
  resIds: string[]
  stockHoldIds: string[]
  milestones: Milestone[]
  sessions: { label: string; date: string; pieces: number; done: boolean }[]
  deductions: Deduction[]
  log: Log<string>[]
}

/* ---------- configuration ---------- */
export interface AlterationOption { id: string; label: string; price: number; days: number; forModes: Mode[] }
export interface Atelier { id: string; name: string; area: string; hours: string }
export interface PinZone { prefix: string; city: string; rent: boolean; buy: boolean; days: number }
export interface Config {
  durations: Duration[]
  prepBuffer: number
  cleaningBuffer: number
  holdMinutes: number
  ateliers: Atelier[]
  zones: PinZone[]
  rentDelivery: number
  buyDelivery: number
  expressDelivery: number
  alterations: AlterationOption[]
  taxRate: number
  taxMode: 'inclusive' | 'exclusive'
  purchaseDiscountPct: number
  returnDays: number
  exchangeAllowed: boolean
  alteredReturnable: boolean
  cancelDays: number
  lateFeePerDay: number
  b2bBulkPct: number
  autoClock: boolean
}

export interface DemoData {
  version: number
  clock: string
  clockLive: boolean
  lang: Lang
  products: Product[]
  units: GarmentUnit[]
  reservations: Reservation[]
  stock: Record<string, Partial<Record<Size, Stock>>>
  stockHolds: StockHold[]
  config: Config
  prefs: Prefs
  wishlist: string[]
  cart: CartLine[]
  checkout: Checkout
  orders: Order[]
  appointments: Appointment[]
  tickets: Ticket[]
  notes: Note[]
  reviews: Review[]
  account: Account
  partner: Partner | null
  enquiries: Enquiry[]
  b2bDraft: { event: B2BEvent; lines: BulkLine[] }
  seq: { rent: number; buy: number; mix: number; b2b: number; fit: number; help: number; id: number }
}
