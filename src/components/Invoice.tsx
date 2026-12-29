import { useD, useAct } from '@/lib/store'
import type { Order } from '@/lib/types'
import { inr, longDate } from '@/lib/format'
import { Btn, Sheet } from '@/ui/kit'

export function invoiceText(o: Order) {
  const T = o.totals, L: string[] = [`AmazeCloset demo invoice (simulated, not a tax invoice)`, `Reference: ${o.ref}`, `Date: ${longDate(o.createdAt)}`, `Customer: ${o.contact.name}`, '']
  for (const r of o.rentals) L.push(`Rental: ${r.line.name}, size ${r.line.size}, ${r.plan.duration} days: ${inr(r.line.unitPrice)}`)
  for (const l of o.purchase?.lines ?? []) L.push(`Purchase: ${l.name}, size ${l.size} x ${l.qty}: ${inr(l.unitPrice * l.qty)}`)
  if (T.alterations) L.push(`Fitting and alterations: ${inr(T.alterations)}`)
  L.push(`Delivery: ${inr(T.delivery)}`)
  if (T.discount) L.push(`Discount: ${inr(-T.discount)}`)
  L.push(T.taxAdded ? `Taxes: ${inr(T.taxAdded)}` : `Taxes included (demo rate): ${inr(T.taxIncluded)}`)
  if (T.deposits) L.push(`Refundable deposit, not revenue: ${inr(T.deposits)}`)
  L.push(`Total paid (simulated): ${inr(T.total)}`)
  return L.join('\n')
}
export function InvoiceSheet({ o, onClose }: { o: Order; onClose: () => void }) {
  const d = useD(), { say } = useAct(), T = o.totals
  const save = async () => {
    const text = invoiceText(o)
    try { await navigator.clipboard.writeText(text); say('Invoice text copied.') } catch { /* clipboard blocked */ }
    try { const u = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); const a = Object.assign(document.createElement('a'), { href: u, download: `${o.ref}-invoice.txt` }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000) } catch { /* downloads blocked in this frame */ }
  }
  const row = (a: string, b: string, strong?: boolean) => <div className={`flex justify-between gap-6 py-2 ${strong ? 'border-t-2 border-[#1d1814] text-[1.1rem] font-bold' : 'border-b border-paper-line'}`}><span>{a}</span><span className="num">{b}</span></div>
  return (
    <Sheet title="Invoice" onClose={onClose} wide foot={<div className="flex flex-wrap items-center gap-3"><Btn sm onClick={save}>Download invoice</Btn><p className="text-sm text-mute">Saves a text copy, and copies it to your clipboard.</p></div>}>
      <div className="paper p-6 tab:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4"><img src="images/logo-dark.png" alt="AmazeCloset" className="w-[150px]" /><p className="border border-dashed border-wine px-3 py-1.5 text-sm font-semibold text-wine">Simulated. Not a tax invoice.</p></div>
        <div className="mt-6 grid gap-5 text-[0.95rem] tab:grid-cols-2"><div><p className="text-paper-mute">Billed to</p><p className="font-semibold">{o.contact.name}</p><p>{[o.address.line1, o.address.area, o.address.city, o.address.pin].filter(Boolean).join(', ') || 'Atelier pickup'}</p></div><div><p className="text-paper-mute">Reference</p><p className="num font-semibold">{o.ref}</p><p>{longDate(o.createdAt)}</p><p className="num text-sm text-paper-mute">Payment {o.payment.txn}</p></div></div>
        <div className="mt-6">
          {o.rentals.map((r) => <div key={r.ref}>{row(`Rental: ${r.line.name}, size ${r.line.size}, ${r.plan.duration} days`, inr(r.line.unitPrice))}</div>)}
          {o.purchase?.lines.map((l, i) => <div key={i}>{row(`${l.name}, ${l.size === 'Free' ? 'one size' : `size ${l.size}`}${l.qty > 1 ? `, quantity ${l.qty}` : ''}`, inr(l.unitPrice * l.qty))}</div>)}
          {T.alterations > 0 && row('Fitting and alterations', inr(T.alterations))}{row('Delivery', T.delivery ? inr(T.delivery) : 'Free')}{T.discount > 0 && row('Discount', inr(-T.discount))}
          {T.taxAdded ? row(`Taxes, ${d.config.taxRate}% demo rate`, inr(T.taxAdded)) : row(`Taxes included, ${d.config.taxRate}% demo rate`, inr(T.taxIncluded))}
          {T.deposits > 0 && row('Refundable deposit, held separately', inr(T.deposits))}{row('Total paid', inr(T.total), true)}
        </div>
      </div>
    </Sheet>
  )
}
