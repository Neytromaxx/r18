<script setup>
// Strimer daromadi: balanslar, yechish soʻrovi va soʻrovlar tarixi.
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import BaseModal from '@/shared/components/BaseModal.vue'
import { errText } from '@/shared/utils/apiError'
import { formatDate } from '@/shared/utils/format'
import { fmtSom } from '@/shared/utils/money'
import { payoutsApi } from '../api/payouts.api'
import PayoutForm from './PayoutForm.vue'

const LIMIT = 20
const STATUS = {
  pending: { label: 'Koʻrib chiqilmoqda', cls: 'warn' },
  processing: { label: 'Oʻtkazilmoqda', cls: 'warn' },
  paid: { label: 'Toʻlandi', cls: 'ok' },
  rejected: { label: 'Rad etildi', cls: 'bad' },
  cancelled: { label: 'Bekor qilindi', cls: '' },
}
const loading = ref(true)
const failed = ref(false)
const me = ref(null)
const requests = ref([])
const total = ref(0)
const cancelling = ref(null)
const busy = ref(false)

const rules = computed(() => me.value?.settings || {})
const blocked = computed(() => {
  switch (me.value?.blocked_reason) {
    case 'payouts_disabled': return 'Yechish tez orada ochiladi.'
    case 'streamer_not_approved': return 'Yechish uchun strimer sahifangiz tasdiqlangan boʻlishi kerak.'
    case 'payout_open_exists': return 'Yangi soʻrovni avvalgisi yakunlangach yuborasiz.'
    case 'payout_below_min': return `Yechish uchun kamida ${fmtSom(rules.value.min_amount)} soʻm kerak.`
    default: return ''
  }
})

async function load() {
  failed.value = false
  try {
    const [a, b] = await Promise.all([payoutsApi.me(), payoutsApi.requests({ limit: LIMIT, offset: 0 })])
    me.value = a.data
    requests.value = b.data.items
    total.value = b.data.total
  } catch {
    failed.value = !me.value
  } finally {
    loading.value = false
  }
}
async function more() {
  try {
    const { data } = await payoutsApi.requests({ limit: LIMIT, offset: requests.value.length })
    requests.value.push(...data.items)
    total.value = data.total
  } catch (e) {
    toast.error(errText(e, 'Yuklanmadi'))
  }
}
async function cancel() {
  busy.value = true
  try {
    await payoutsApi.cancel(cancelling.value.id)
    toast.success('Soʻrov bekor qilindi, pul balansga qaytdi')
  } catch (e) {
    toast.error(errText(e, 'Bekor qilinmadi'))
  } finally {
    busy.value = false
    cancelling.value = null
    load()
  }
}
onMounted(load)
</script>

<template>
  <div class="earn" data-test="earnings">
    <div v-if="loading" class="muted">Yuklanmoqda…</div>
    <div v-else-if="failed" class="muted">
      <p>Daromad yuklanmadi.</p>
      <button class="link" @click="load">Qayta yuklash</button>
    </div>
    <template v-else>
      <section class="bal">
        <div class="main">
          <span>Yechish mumkin</span>
          <b data-test="bal-available">{{ fmtSom(me.balances.available) }} <small>soʻm</small></b>
          <p>{{ me.payouts_enabled ? 'Kartangizga hozir soʻrashingiz mumkin boʻlgan pul.' : 'Yechish ochilganda kartangizga soʻrashingiz mumkin boʻlgan pul.' }}</p>
        </div>
        <dl>
          <div>
            <dt>Kutilmoqda</dt><dd data-test="bal-hold">{{ fmtSom(me.balances.on_hold) }} soʻm</dd>
            <p>Yangi donatlar {{ rules.hold_days }} kundan keyin yechiladi.</p>
          </div>
          <div>
            <dt>Yechish jarayonida</dt><dd data-test="bal-progress">{{ fmtSom(me.balances.in_progress) }} soʻm</dd>
            <p>Yuborilgan soʻrovingizdagi pul.</p>
          </div>
        </dl>
      </section>

      <section class="box">
        <h2>Kartaga yechish</h2>
        <p v-if="rules.schedule_text" class="hint">{{ rules.schedule_text }}</p>
        <PayoutForm
          v-if="me.can_request" :available="Number(me.balances.available)" :min-amount="Number(rules.min_amount)"
          @done="load" @stale="load"
        />
        <p v-else class="blocked" data-test="payout-blocked">{{ blocked || 'Hozircha soʻrov yuborib boʻlmaydi.' }}</p>
      </section>

      <section>
        <h2>Soʻrovlar tarixi</h2>
        <p v-if="!requests.length" class="muted small">Hali soʻrov yubormagansiz.</p>
        <ul v-else class="list">
          <li v-for="r in requests" :key="r.id">
            <div class="top">
              <b>{{ fmtSom(r.amount) }} soʻm</b>
              <span class="tag" :class="STATUS[r.status]?.cls">{{ STATUS[r.status]?.label || r.status }}</span>
            </div>
            <p>Karta oxiri {{ r.card_last4 }}, {{ formatDate(r.created_at) }}</p>
            <p v-if="r.reason" class="why">Sabab: {{ r.reason }}</p>
            <p v-if="r.bank_ref">Oʻtkazma raqami: {{ r.bank_ref }}</p>
            <button v-if="r.status === 'pending'" class="link" data-test="payout-cancel" @click="cancelling = r">Bekor qilish</button>
          </li>
        </ul>
        <button v-if="requests.length < total" class="link more" @click="more">Yana koʻrsatish</button>
      </section>
    </template>

    <BaseModal v-if="cancelling" title="Soʻrovni bekor qilasizmi?" :busy="busy" @close="cancelling = null" @submit="cancel">
      <p class="hint">{{ fmtSom(cancelling.amount) }} soʻm balansingizga qaytadi.</p>
      <template #actions="{ close }">
        <button type="button" :disabled="busy" @click="close">Yoʻq</button>
        <button type="submit" class="main" :disabled="busy">Bekor qilish</button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.earn { display: flex; flex-direction: column; gap: 22px; }
.muted { color: var(--c-text-dim); text-align: center; padding: 30px 12px; font-size: 0.875rem; }
.muted.small { padding: 14px 0; text-align: start; }
h2 { font-size: 1rem; font-weight: 800; margin-bottom: 8px; }
.bal .main span { font-size: 0.85rem; color: var(--c-text-dim); }
.bal .main b { display: block; font-size: 2.1rem; font-weight: 900; line-height: 1.15; font-variant-numeric: tabular-nums; }
.bal small { font-size: 1rem; font-weight: 700; color: var(--c-text-dim); }
.bal p, .hint { font-size: 0.8rem; color: var(--c-text-dim); line-height: 1.45; }
.bal dl { margin-top: 14px; border-top: 1px solid var(--glass-border); }
.bal dl > div { display: grid; grid-template-columns: 1fr auto; padding: 11px 0; border-bottom: 1px solid var(--glass-border); }
.bal dt { font-size: 0.9rem; }
.bal dd { font-weight: 800; font-variant-numeric: tabular-nums; }
.bal dl p { grid-column: 1 / -1; }
.box { padding: 16px; border-radius: 16px; background: rgba(6, 13, 26, 0.45); border: 1px solid var(--glass-border); }
.box .hint { margin-bottom: 12px; }
.blocked { font-size: 0.9rem; color: var(--c-text-dim); }
.list { list-style: none; }
.list li { padding: 12px 0; border-bottom: 1px solid var(--glass-border); font-size: 0.82rem; color: var(--c-text-dim); }
.top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.top b { font-size: 1rem; color: var(--c-text); font-variant-numeric: tabular-nums; }
.why { color: var(--c-text); overflow-wrap: anywhere; }
.tag { padding: 2px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; border: 1px solid var(--glass-border); }
.tag.ok { color: #5fe08e; border-color: rgba(34, 197, 94, 0.45); }
.tag.warn { color: #ffc25c; border-color: rgba(245, 158, 11, 0.45); }
.tag.bad { color: #ff8a8a; border-color: rgba(239, 68, 68, 0.5); }
.link { min-height: 36px; color: var(--c-accent); font-weight: 700; font-size: 0.85rem; background: none; }
.link:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.more { display: block; margin: 8px auto 0; }
</style>
