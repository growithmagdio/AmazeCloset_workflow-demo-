# AmazeCloset: Customer Experience Demo

A standalone, interactive demonstration of renting, buying, fitting and B2B partnerships with AmazeCloset.
It is a separate project. It does not import from, write to, or deploy over the existing AmazeCloset website.

**Everything is simulated.** No payment, message, booking or delivery is real. There are no API keys and no backend.

## Run it

Needs Node.js 20.19 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check, then build to dist/
npm run preview    # serve the build at http://localhost:4173
npm test           # business rules and every presentation scene
```

## Deploy it

`dist/` is a plain static site, so any static host works. Create a **new** project; do not reuse the existing AmazeCloset one.

- **Vercel:** Add New > Project > import this folder's own repository. Framework: Vite. Build: `npm run build`. Output: `dist`.
- **Cloudflare Pages or Netlify:** Build `npm run build`, output `dist`.
- **Any web server:** upload the contents of `dist/`. Paths are relative, so a sub-folder works too.

Opening `dist/index.html` by double-clicking will not work, because browsers block modules on `file://`. Use `npm run preview`.

## Where things are

| Address | What it opens |
|---|---|
| `#/` | Customer website |
| `#/present` | Client presentation mode |
| `#/admin` | Demo administration panel |
| `#/b2b` | Partner portal |

Data is saved in the browser (local storage). The website and presentation mode keep separate data, so presenting never disturbs a manual run. "Reset all demo data" is in Demo tools, in the presentation menu, and in Admin > Configuration.

### Presentation keys

Left and right arrows change scene. Space starts or stops auto-play. Clicking inside the frame stops auto-play, because every scene is live.

## How it is built

React 19, TypeScript, Tailwind CSS 4, Zustand, Vite. Fonts and images are bundled.

| Folder | Contents |
|---|---|
| `src/lib/types.ts` | Data model: products, variants, garment units, reservations, holds, stock, orders, quotations, refunds, notifications |
| `src/lib/engine.ts` | Every business rule. No React and no browser code, so it can move to a server |
| `src/lib/catalog.ts` | Products, stock, service areas, default settings |
| `src/lib/seed.ts` | Original sample data, placed through the same rules as a real order |
| `src/lib/i18n.ts` | English, Hindi and Tamil strings |
| `src/components`, `src/ui` | Reusable parts: cards, gallery, Rent/Buy switch, calendar, size picker, timelines, forms |
| `src/pages` | Customer and partner pages |
| `src/admin` | Administration panel |
| `src/presenter` | Presentation mode and its prepared scenes |
| `tests` | Automated tests |

## What is included

1. Rental journey in 10 scenes, from discovery to the deposit refund.
2. Purchase journey in 10 scenes, with returns and exchanges.
3. B2B journey in 10 steps: registration, bulk builder, quotation versions, coordination, reconciliation.
4. One bag for rentals and purchases, with one payment and separate tracking.
5. Fitting and styling: size guide, alterations, custom fit requests, atelier and video appointments.
6. Find My Look, filters, sorting, wishlist, reviews, invoices, message previews and a simulated concierge.
7. Inventory by individual garment: holds, preparation, cleaning, alteration and maintenance days, and shared pieces.
8. Simulated UPI, card and net banking payments: success, failure, pending, retry and expired hold.
9. Admin panel: figures, orders, fulfilment, refunds, catalogue, rental calendar, quotations, appointments and settings.
10. Presentation mode: 6 journeys, 12 scenarios, auto-play, phone and desktop previews, full screen, reset.

## Needs client approval before production

**Prices**
- All selling prices, including ₹1,25,000 for Zohra. They are labelled as demo prices until confirmed in Admin > Catalogue.
- Rental prices and deposits for pieces not listed in the brief (Kavya, and jewellery).
- Alteration prices, express delivery (₹950) and the late fee (₹2,500 a day).
- Tax: 18%, included in prices. This is a placeholder. An accountant must confirm rates for rentals and for sales.
- B2B: 12% off for 10 or more pieces, half deposits, 40/60 payment terms, fitting and logistics charges.

**Policies**
- Free cancellation up to 10 days before delivery. Purchase returns within 7 days. No returns on altered pieces.
- Buffers of 2 preparation days and 3 cleaning days. A checkout hold of 10 minutes.
- What counts as damage, how deductions are evidenced, and how quickly deposits are refunded.

**Operations**
- Serviceable PIN codes and delivery times. Atelier names, addresses and hours. Phone and WhatsApp numbers (placeholders here).
- Stock and rental unit counts, garment measurements and the size chart.

**Content**
- Tara, Ishaan and Kavya are illustrative products made for this demo.
- Product photographs are AI-generated campaign images, including the back views and close-ups. Replace them with photographs of the real garments before selling or renting, because customers will rely on them.
- Hindi and Tamil cover the main navigation and buttons. They need a native review, and longer text is still in English.
- Reviews: none are invented. Connect a verified review source.

**Technical**
- This demo keeps stock in one browser. A live service needs a server that locks stock across many customers at once, a payment gateway, real sign-in, and consent and privacy handling for customer data.
