/** Indian digit grouping: 125000 -> ₹1,25,000 */
export const inr = (n: number) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')

const parts = (iso: string) => iso.split('-').map(Number) as [number, number, number]
const utc = (iso: string) => { const [y, m, d] = parts(iso); return Date.UTC(y, m - 1, d) }
export const addDays = (iso: string, n: number) => new Date(utc(iso) + n * 864e5).toISOString().slice(0, 10)
export const diffDays = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 864e5)
export const maxDate = (a: string, b: string) => (a > b ? a : b)
const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const weekday = (iso: string) => new Date(utc(iso)).getUTCDay()
export const monthName = (m: number) => M[m]
/** 9 January 2027 */
export const longDate = (iso: string) => { if (!iso) return '—'; const [y, m, d] = parts(iso); return `${d} ${M[m - 1]} ${y}` }
/** Sat, 9 Jan */
export const shortDate = (iso: string) => { if (!iso) return '—'; const [, m, d] = parts(iso); return `${D[weekday(iso)].slice(0, 3)}, ${d} ${M[m - 1].slice(0, 3)}` }
export const dayMonth = (iso: string) => { const [, m, d] = parts(iso); return `${d} ${M[m - 1].slice(0, 3)}` }
export const localToday = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}` }
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
export const listAnd = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1))
