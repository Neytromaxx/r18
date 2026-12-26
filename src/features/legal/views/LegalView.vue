<script setup>
// Huquqiy sahifalar: /legal/{offer|payment|security|privacy|rules}.
// Matn src/content/legal da turadi, bu yerda faqat koʻrinish.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { LEGAL_DOCS, isReady } from '@/content/legal'
import SiteFooter from '@/shared/components/SiteFooter.vue'

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']

const route = useRoute()
const doc = computed(() => LEGAL_DOCS.find((d) => d.slug === route.params.doc) || LEGAL_DOCS[0])
const ready = computed(() => isReady(doc.value))
const effective = computed(() => {
  const [y, m, d] = String(doc.value.effective).split('-').map(Number)
  return MONTHS[m - 1] ? `${y}-yil ${d}-${MONTHS[m - 1]}` : doc.value.effective
})
</script>

<template>
  <div class="legal">
    <h1>{{ doc.title }}</h1>
    <article v-if="ready" data-test="legal-text">
      <p class="meta">{{ doc.version }}-tahrir, {{ effective }}dan kuchda</p>
      <template v-for="(b, i) in doc.body" :key="i">
        <h2 v-if="b.h">{{ b.h }}</h2>
        <p v-else-if="b.p">{{ b.p }}</p>
        <component :is="b.ol ? 'ol' : 'ul'" v-else-if="b.ul || b.ol">
          <li v-for="(t, j) in b.ul || b.ol" :key="j">{{ t }}</li>
        </component>
      </template>
    </article>
    <p v-else class="soon" data-test="legal-soon">Matn tez orada</p>
    <SiteFooter />
  </div>
</template>

<style scoped>
.legal { max-width: 720px; margin: 0 auto; padding: 28px 16px 110px; display: flex; flex-direction: column; gap: 14px; }
article { display: flex; flex-direction: column; gap: 12px; line-height: 1.65; overflow-wrap: anywhere; }
h1 { font-size: 1.5rem; font-weight: 900; }
h2 { font-size: 1.05rem; font-weight: 800; margin-top: 10px; }
ul, ol { padding-inline-start: 22px; display: flex; flex-direction: column; gap: 6px; }
ul { list-style: disc; }
ol { list-style: decimal; }
.meta { font-size: 0.82rem; color: var(--c-text-dim, #9fb2c8); }
.soon { color: var(--c-text-dim, #9fb2c8); padding: 24px; text-align: center; border-radius: 14px; border: 1px dashed var(--glass-border, rgba(89, 133, 189, 0.25)); }
</style>
