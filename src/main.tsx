import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

/** Arrow keys move between the options of any choice group or tab set. */
document.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement, role = t.getAttribute?.('role')
  if ((role !== 'radio' && role !== 'tab') || !/^Arrow/.test(e.key)) return
  const all = [...(t.closest('[role=radiogroup],[role=tablist]')?.querySelectorAll<HTMLButtonElement>(`[role=${role}]:not(:disabled)`) ?? [])]
  if (all.length < 2) return
  e.preventDefault()
  all[(all.indexOf(t as HTMLButtonElement) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus()
}, true)

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
