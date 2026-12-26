<script setup>
// /contacts — xizmat koʻrsatuvchi rekvizitlari va qoʻllab-quvvatlash.
import { REQUISITES, SUPPORT_URL, TELEGRAM_URL } from '@/shared/constants/requisites'
import SiteFooter from '@/shared/components/SiteFooter.vue'
</script>

<template>
  <div class="contacts">
    <h1>Aloqa</h1>
    <dl v-if="REQUISITES.length" data-test="requisites">
      <div v-for="r in REQUISITES" :key="r.key">
        <dt>{{ r.label }}</dt>
        <dd><a v-if="r.href" :href="r.href">{{ r.value }}</a><template v-else>{{ r.value }}</template></dd>
      </div>
    </dl>
    <p v-else class="soon" data-test="contacts-soon">Maʼlumot tez orada</p>

    <section v-if="SUPPORT_URL || TELEGRAM_URL" class="help">
      <h2>Yordam kerakmi?</h2>
      <a v-if="SUPPORT_URL" :href="SUPPORT_URL" target="_blank" rel="noopener"><i class="fa-solid fa-headset"></i> Qoʻllab-quvvatlashga yozish</a>
      <a v-if="TELEGRAM_URL" :href="TELEGRAM_URL" target="_blank" rel="noopener"><i class="fa-brands fa-telegram"></i> Telegram kanal</a>
    </section>
    <SiteFooter bare />
  </div>
</template>

<style scoped>
.contacts { max-width: 720px; margin: 0 auto; padding: 28px 16px 110px; display: flex; flex-direction: column; gap: 16px; }
h1 { font-size: 1.5rem; font-weight: 900; }
h2 { font-size: 1.05rem; font-weight: 800; }
dl > div { padding: 12px 0; border-bottom: 1px solid var(--glass-border, rgba(89, 133, 189, 0.25)); }
dt { font-size: 0.82rem; color: var(--c-text-dim, #9fb2c8); }
dd { font-weight: 700; overflow-wrap: anywhere; }
a { color: var(--c-accent, #00d4ff); }
.help { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
.help a { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; font-weight: 700; }
.soon { color: var(--c-text-dim, #9fb2c8); padding: 24px; text-align: center; border-radius: 14px; border: 1px dashed var(--glass-border, rgba(89, 133, 189, 0.25)); }
</style>
