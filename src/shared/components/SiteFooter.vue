<script setup>
// Sayt pastki qismi: hujjatlar, aloqa, rekvizitlar va karta logotiplari.
// Rekvizit va havolalar muhitdan (VITE_LEGAL_*, VITE_TELEGRAM_URL): sozlanmagan
// boʻlsa koʻrsatilmaydi, taxminiy qiymat yozilmaydi.
import { LEGAL_DOCS } from '@/content/legal'
import { CARD_LOGOS, REQUISITES, TELEGRAM_URL } from '@/shared/constants/requisites'

// `bare` — rekvizitsiz: "Aloqa" sahifasida ular tepada turibdi
defineProps({ bare: { type: Boolean, default: false } })

const year = new Date().getFullYear()
</script>

<template>
  <footer class="site-footer" data-test="site-footer">
    <nav class="links" aria-label="Hujjatlar">
      <RouterLink v-for="d in LEGAL_DOCS" :key="d.slug" :to="`/legal/${d.slug}`">{{ d.title }}</RouterLink>
      <RouterLink to="/contacts">Aloqa</RouterLink>
      <a v-if="TELEGRAM_URL" :href="TELEGRAM_URL" target="_blank" rel="noopener">
        <i class="fa-brands fa-telegram"></i> Telegram
      </a>
    </nav>
    <div v-if="CARD_LOGOS.length" class="cards" data-test="card-logos">
      <img v-for="c in CARD_LOGOS" :key="c.id" :src="c.src" :alt="c.alt" height="24" loading="lazy" />
    </div>
    <address v-if="REQUISITES.length && !bare" class="req" data-test="footer-requisites">
      <template v-for="r in REQUISITES" :key="r.key">
        <a v-if="r.href" :href="r.href">{{ r.value }}</a>
        <span v-else>{{ r.value }}</span>
      </template>
    </address>
    <p class="copy">© {{ year }} Epsilon Donation · mydonation.uz</p>
  </footer>
</template>

<style scoped>
.site-footer { margin-top: 24px; padding: 18px 8px 8px; border-top: 1px solid var(--glass-border, rgba(89, 133, 189, 0.25)); text-align: center; display: flex; flex-direction: column; gap: 10px; }
.links { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 16px; }
.links a { color: var(--c-text-dim, #9fb2c8); font-size: 0.82rem; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; min-height: 32px; }
.links a:hover, .req a:hover { color: var(--c-accent, #00d4ff); }
.cards { display: flex; justify-content: center; align-items: center; gap: 14px; }
.cards img { height: 24px; width: auto; }
.req { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px 14px; font-style: normal; font-size: 0.78rem; color: var(--c-text-dim, #9fb2c8); overflow-wrap: anywhere; }
.req a { color: inherit; }
.copy { color: var(--c-text-dim, #9fb2c8); font-size: 0.74rem; opacity: 0.7; }
</style>
