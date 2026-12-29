import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { DemoStore, siteStore } from '@/lib/store'
import { HashRouter, StageCtx, match, useRouter } from '@/lib/router'
import { ConciergeProvider } from '@/components/Concierge'
import { Shell } from '@/components/Shell'
import { HomePage, OccasionsPage } from '@/pages/Home'
import { ShopPage } from '@/pages/Shop'
import { FindPage } from '@/pages/Find'
import { ProductPage } from '@/pages/Product'
import { BagPage, CheckoutPage, ConfirmedPage, PayPage, ReservePage } from '@/pages/Checkout'
import { OrderPage, OrdersPage, RentalPage, RentalReturnPage, RentalsPage } from '@/pages/Track'
import { AccountPage, BookFittingPage, FittingPage, PoliciesPage, SupportPage, WishlistPage } from '@/pages/More'
import { B2BBuilder, B2BDashboard, B2BEventPage, B2BHome, B2BProject, B2BRegister } from '@/pages/B2B'
import { Btn, Empty, Page } from '@/ui/kit'

const Admin = lazy(() => import('@/admin/Admin'))
const Presenter = lazy(() => import('@/presenter/Presenter'))

const ROUTES: [string, (p: Record<string, string>) => React.ReactNode][] = [
  ['/', () => <HomePage />], ['/shop', () => <ShopPage />], ['/occasions', () => <OccasionsPage />], ['/find', () => <FindPage />], ['/p/:slug', (p) => <ProductPage slug={p.slug} />],
  ['/wishlist', () => <WishlistPage />], ['/bag', () => <BagPage />], ['/fitting', () => <FittingPage />], ['/book-fitting', () => <BookFittingPage />], ['/reserve/:id', (p) => <ReservePage lineId={p.id} />],
  ['/checkout', () => <CheckoutPage />], ['/pay', () => <PayPage />], ['/confirmed/:ref', (p) => <ConfirmedPage refId={p.ref} />], ['/orders', () => <OrdersPage />], ['/rentals', () => <RentalsPage />],
  ['/rental/:ref', (p) => <RentalPage refId={p.ref} />], ['/rental/:ref/return', (p) => <RentalReturnPage refId={p.ref} />], ['/order/:ref', (p) => <OrderPage refId={p.ref} />],
  ['/b2b', () => <B2BHome />], ['/b2b/register', () => <B2BRegister />], ['/b2b/event', () => <B2BEventPage />], ['/b2b/collection', () => <B2BBuilder />], ['/b2b/dashboard', () => <B2BDashboard />], ['/b2b/project/:ref', (p) => <B2BProject refId={p.ref} />],
  ['/support', () => <SupportPage />], ['/account', () => <AccountPage />], ['/policies', () => <PoliciesPage />],
]
const Loading = () => <div className="grid min-h-[60vh] place-items-center text-mute" role="status">Loading…</div>

/** The customer website and admin panel. Also mounted inside the presentation frame. */
export function Site() {
  const { path } = useRouter()
  if (path.startsWith('/admin')) return <Suspense fallback={<Loading />}><Admin /></Suspense>
  for (const [pattern, render] of ROUTES) { const m = match(pattern, path); if (m) return <Shell><div key={path} className="fade">{render(m)}</div></Shell> }
  return <Shell><Page title="Page not found"><Empty title="This page has moved" action={<Btn to="/">Go to the home page</Btn>}>Use the menu, or start from the home page.</Empty></Page></Shell>
}

const isPresent = () => /^#\/?present/.test(location.hash)
export function App() {
  const [present, setPresent] = useState(isPresent), [overlay, setOverlay] = useState<HTMLElement | null>(null)
  useEffect(() => { const f = () => setPresent(isPresent()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const top = useCallback(() => scrollTo(0, 0), [])
  const stage = useMemo(() => ({ frame: false, overlay, top }), [overlay, top])
  if (present) return <Suspense fallback={<Loading />}><Presenter /></Suspense>
  return (
    <DemoStore store={siteStore}>
      <StageCtx.Provider value={stage}>
        <div style={{ '--sh': '100dvh' } as React.CSSProperties}>
          <HashRouter><ConciergeProvider><div className="stage"><Site /></div></ConciergeProvider></HashRouter>
          <div ref={setOverlay} className="stage pointer-events-none fixed inset-0 z-50" />
        </div>
      </StageCtx.Provider>
    </DemoStore>
  )
}
