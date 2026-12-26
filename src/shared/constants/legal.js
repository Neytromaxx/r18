// Strimer roziligi bogʻlanadigan versiya huquqiy matnlardan olinadi.
import { CONSENT_VERSION } from '@/content/legal'

export { CONSENT_VERSION }

// Haqiqiy matn chiqqach, eski versiyaga rozi boʻlganlardan qayta soʻraladi
export const CONSENT_READY = CONSENT_VERSION !== 'draft'
