import { expect, it } from 'vitest'
import { JOURNEYS, SCENARIOS, stateFor } from '../src/presenter/scenes'

it('has the six journeys and twelve scenarios from the brief', () => {
  expect(JOURNEYS.map((j) => j.id)).toEqual(['rental', 'purchase', 'b2b', 'mixed', 'fitting', 'admin'])
  expect(JOURNEYS.slice(0, 3).every((j) => j.scenes.length === 10)).toBe(true)
  expect(SCENARIOS).toHaveLength(12)
})
for (const j of [...JOURNEYS, ...SCENARIOS]) for (const [i, s] of j.scenes.entries()) for (const b of s.beats)
  it(`${j.id} ${i + 1} ${b.label} loads the same sample every time`, () => {
    const strip = (x: ReturnType<typeof stateFor>) => { const { checkout, reservations, stockHolds, ...rest } = x.data; return { path: x.path, rest, n: [reservations.length, stockHolds.length, checkout.status] } }
    expect(strip(stateFor(b))).toEqual(strip(stateFor(b)))
  })
