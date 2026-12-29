import { createContext, useContext, useState, type ReactNode } from 'react'
import { useAct, useD } from '@/lib/store'
import { useRouter } from '@/lib/router'
import { openTicket } from '@/lib/engine'
import { inr } from '@/lib/format'
import { Btn, Sheet, cx } from '@/ui/kit'

const Ctx = createContext<{ topic: string | null; open: (about: string) => void; close: () => void }>(null!)
export const useConcierge = () => useContext(Ctx)
export function ConciergeProvider({ children }: { children: ReactNode }) {
  const [topic, set] = useState<string | null>(null)
  return <Ctx.Provider value={{ topic, open: set, close: () => set(null) }}>{children}</Ctx.Provider>
}
/** WhatsApp-style help. Replies come from a fixed list, and nothing leaves the page. */
export function Concierge() {
  const { topic, close } = useConcierge(), d = useD(), { mutate } = useAct(), { go } = useRouter()
  const [log, setLog] = useState<{ me: boolean; text: string; to?: string; cta?: string }[]>([]), [msg, setMsg] = useState('')
  if (topic === null) return null
  const c = d.config
  const quick: [string, string, string?, string?][] = [
    ['How does the deposit work?', `The deposit is separate from the rental charge. After you return the outfit we inspect it, then release the deposit. Late returns cost ${inr(c.lateFeePerDay)} a day, and any repair is documented and shown to you before it is deducted.`, '/policies', 'Read the policy'],
    ['Can you alter it for me?', 'Yes. Rental alterations are reversible, so the garment is never cut. A custom fit is confirmed by our tailors before work begins.', '/fitting', 'See fitting options'],
    ['Which PIN codes do you serve?', `Rentals reach ${c.zones.filter((z) => z.rent).map((z) => z.city).join(', ')}. Purchases also go to ${c.zones.filter((z) => !z.rent && z.buy).map((z) => z.city).join(', ')}. You can always collect from an atelier.`],
    ['I need help choosing', 'Tell us the occasion and we will narrow it down, or book thirty minutes with a stylist.', '/book-fitting?kind=styling', 'Book a stylist'],
  ]
  const send = (text: string) => {
    const ref = mutate((x) => openTicket(x, 'Concierge chat', text, topic || 'General', x.checkout.contact))
    setLog((l) => [...l, { me: true, text }, { me: false, text: `Thank you. In the live service a stylist would reply here on WhatsApp. This demo has logged your message as ${ref}.`, to: '/support', cta: 'View enquiry' }])
    setMsg('')
  }
  return (
    <Sheet title="Concierge" side onClose={close} foot={
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (msg.trim()) send(msg.trim()) }}>
        <label htmlFor="chat-msg" className="sr-only">Message</label><input id="chat-msg" className="field" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Write a message" /><Btn type="submit" sm disabled={!msg.trim()}>Send</Btn>
      </form>}>
      <p className="border border-dashed border-gold/60 px-3 py-2 text-sm text-gold-2">Simulated WhatsApp concierge. No message is sent.</p>
      <div className="mt-5 space-y-3" aria-live="polite">
        <Bubble>Namaste, welcome to AmazeCloset. {topic ? <>Are you asking about <strong>{topic}</strong>?</> : 'How can we help?'}</Bubble>
        {log.map((m, i) => <Bubble key={i} me={m.me}>{m.text}{m.to && <button type="button" className="lnk mt-1 block font-semibold" onClick={() => { close(); go(m.to!) }}>{m.cta}</button>}</Bubble>)}
      </div>
      <div className="mt-6 flex flex-col items-start gap-2">{quick.map(([q, a, to, cta]) => <button key={q} type="button" className="chip !justify-start text-left" onClick={() => setLog((l) => [...l, { me: true, text: q }, { me: false, text: a, to, cta }])}>{q}</button>)}</div>
    </Sheet>
  )
}
const Bubble = ({ me, children }: { me?: boolean; children: ReactNode }) => <div className={cx('rise max-w-[86%] px-4 py-3 text-[0.95rem]', me ? 'ml-auto bg-wine text-ivory' : 'bg-cocoa-2')}>{children}</div>
