<script setup>
// Ariza holati: koʻrib chiqilmoqda / tasdiqlangan / rad etilgan / toʻxtatilgan.
import { computed } from 'vue'
import { formatDate } from '@/shared/utils/format'

const props = defineProps({
  profile: { type: Object, required: true },
  // Eski profil: havola yoki rozilik yoʻq, moderator uni tasdiqlay olmaydi
  incomplete: { type: Boolean, default: false },
})
const SUPPORT_URL = import.meta.env.VITE_SUPPORT_URL || import.meta.env.VITE_TELEGRAM_URL || ''

const view = computed(() => {
  const p = props.profile
  if (p.status === 'approved') {
    return { cls: 'ok', icon: 'fa-circle-check', title: 'Tasdiqlangan', text: 'Sahifangiz donat qabul qilmoqda.' }
  }
  if (p.status === 'rejected') {
    return { cls: 'bad', icon: 'fa-circle-xmark', title: 'Rad etilgan', text: 'Sababini tuzating va arizani qayta yuboring.' }
  }
  if (p.status === 'suspended') {
    return { cls: 'bad', icon: 'fa-circle-pause', title: 'Toʻxtatilgan', text: 'Sahifangiz donat qabul qilmaydi.' }
  }
  if (props.incomplete) {
    return { cls: 'warn', icon: 'fa-circle-exclamation', title: 'Ariza toʻliq emas', text: 'Kanal havolasini kiriting, qoidalarga rozilik bering va arizani yuboring. Shundan keyin moderator koʻrib chiqadi.' }
  }
  return {
    cls: 'warn', icon: 'fa-clock', title: 'Koʻrib chiqilmoqda',
    text: `Ariza ${formatDate(p.submitted_at)} da yuborildi. Javob shu yerda chiqadi. Hozircha overlay va sozlamalarni tayyorlab qoʻyishingiz mumkin.`,
  }
})
</script>

<template>
  <section class="st" :class="view.cls" data-test="review-status">
    <i class="fa-solid ic" :class="view.icon"></i>
    <div>
      <h2>{{ view.title }}</h2>
      <p>{{ view.text }}</p>
      <p v-if="profile.review_reason && profile.status !== 'approved'" class="reason" data-test="review-reason">
        Sabab: {{ profile.review_reason }}
      </p>
      <a v-if="profile.status === 'suspended' && SUPPORT_URL" :href="SUPPORT_URL" target="_blank" rel="noopener">
        Qoʻllab-quvvatlashga yozish
      </a>
      <p v-else-if="profile.status === 'suspended'">Savol boʻlsa, qoʻllab-quvvatlashga murojaat qiling.</p>
    </div>
  </section>
</template>

<style scoped>
.st { --st: var(--c-warning); display: flex; gap: 12px; padding: 14px; border-radius: 14px; border: 1px solid color-mix(in srgb, var(--st) 45%, transparent); background: color-mix(in srgb, var(--st) 9%, transparent); }
.st.ok { --st: var(--c-success); }
.st.bad { --st: var(--c-danger); }
.ic { color: var(--st); font-size: 20px; margin-top: 2px; }
h2 { font-size: 1rem; font-weight: 800; }
p { font-size: 0.85rem; line-height: 1.5; color: var(--c-text-dim); margin-top: 2px; }
.reason { color: var(--c-text); overflow-wrap: anywhere; }
a { display: inline-block; margin-top: 6px; color: var(--c-accent); font-size: 0.85rem; font-weight: 700; }
</style>
