// Huquqiy hujjatlar roʻyxati. Bu faylni vite.config.js ham oʻqiydi (build
// paytida yetishmayotgan matnni koʻrsatish uchun), shuning uchun bu yerda
// `@` alias va `import.meta.env` ishlatilmaydi.
import offer from './offer.js'
import payment from './payment.js'
import privacy from './privacy.js'
import rules from './rules.js'
import security from './security.js'

export const LEGAL_DOCS = [offer, payment, security, privacy, rules]

export const isReady = (doc) => !!(doc?.body?.length && doc.version && doc.effective)

// Strimer oferta va taqiqlangan kontent qoidalariga rozi boʻladi. Ulardan
// birining versiyasi oʻzgarsa, rozilik qayta soʻraladi. m21 da 40 belgigacha.
export const CONSENT_VERSION = isReady(offer) && isReady(rules)
  ? `oferta-${offer.version}_qoidalar-${rules.version}`
  : 'draft'

// Xizmat koʻrsatuvchi rekvizitlari (Vercel env). Qiymat boʻsh boʻlsa, qator
// koʻrsatilmaydi.
export const REQUISITE_ENV = ['VITE_LEGAL_NAME', 'VITE_LEGAL_ADDRESS', 'VITE_LEGAL_PHONE', 'VITE_LEGAL_EMAIL']

export const CARD_SYSTEMS = ['uzcard', 'humo']
