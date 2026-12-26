import { fileURLToPath, URL } from 'node:url'

import { readdirSync } from 'node:fs'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

import { CARD_SYSTEMS, CONSENT_VERSION, LEGAL_DOCS, REQUISITE_ENV, isReady } from './src/content/legal/index.js'

// Build paytida yetishmayotgan huquqiy matn, rekvizit va logotiplarni aytadi.
// Buildni toʻxtatmaydi.
function legalCheck() {
  return {
    name: 'epsilon-legal-check',
    apply: 'build',
    configResolved({ mode, root, logger }) {
      const env = loadEnv(mode, root, 'VITE_')
      const files = readdirSync(new URL('./src/assets/cards', import.meta.url))
      const docs = LEGAL_DOCS.filter((d) => !isReady(d)).map((d) => `${d.title} (src/content/legal/${d.slug}.js)`)
      const vars = REQUISITE_ENV.filter((k) => !env[k]?.trim())
      const logos = CARD_SYSTEMS.filter((id) => !files.some((f) => new RegExp(`^${id}\\.(svg|png|webp)$`, 'i').test(f)))
      const warn = (what, list) => list.length && logger.warn(`[huquqiy] ${what}: ${list.join(', ')}`)
      warn('Matn, versiya yoki sana yoʻq', docs)
      warn('Rekvizit oʻzgaruvchisi boʻsh', vars)
      warn('Logotip yoʻq (src/assets/cards)', logos)
      if (CONSENT_VERSION.length > 40) logger.warn('[huquqiy] Rozilik versiyasi 40 belgidan uzun, server uni qabul qilmaydi')
    },
  }
}

export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    legalCheck(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2020',
  },
  server: {
    port: 5175,
  },
})
