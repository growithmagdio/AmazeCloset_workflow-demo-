export const isPhone = (v: string) => /^(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/.test(v.trim())
export const isPin = (v: string) => /^[1-9]\d{5}$/.test(v.trim())
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
export const isGst = (v: string) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v.trim().toUpperCase())
export const phoneMsg = 'Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9.'
export const pinMsg = 'Enter a 6-digit PIN code, for example 600041.'
export const emailMsg = 'Enter an email address like name@example.com.'
