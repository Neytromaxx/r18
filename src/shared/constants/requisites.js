// Xizmat koʻrsatuvchi rekvizitlari — Vercel env dan. Boʻsh qiymat koʻrsatilmaydi,
// taxminiy qiymat yozilmaydi.
import { CARD_SYSTEMS } from '@/content/legal'

const clean = (v) => String(v || '').trim()

const phone = clean(import.meta.env.VITE_LEGAL_PHONE)
const email = clean(import.meta.env.VITE_LEGAL_EMAIL)

export const REQUISITES = [
  { key: 'name', label: 'Xizmat koʻrsatuvchi', value: clean(import.meta.env.VITE_LEGAL_NAME) },
  { key: 'address', label: 'Manzil', value: clean(import.meta.env.VITE_LEGAL_ADDRESS) },
  { key: 'phone', label: 'Telefon', value: phone, href: `tel:${phone.replace(/[^+\d]/g, '')}` },
  { key: 'email', label: 'Email', value: email, href: `mailto:${email}` },
].filter((r) => r.value)

export const SUPPORT_URL = clean(import.meta.env.VITE_SUPPORT_URL)
export const TELEGRAM_URL = clean(import.meta.env.VITE_TELEGRAM_URL)

// Logotiplarni egasi beradi: src/assets/cards/{uzcard,humo}.{svg,png,webp}
const files = import.meta.glob('@/assets/cards/*.{svg,png,webp}', { eager: true, query: '?url', import: 'default' })
export const CARD_LOGOS = CARD_SYSTEMS
  .map((id) => {
    const path = Object.keys(files).find((f) => f.split('/').pop().replace(/\.\w+$/, '').toLowerCase() === id)
    return path && { id, alt: id.toUpperCase(), src: files[path] }
  })
  .filter(Boolean)
