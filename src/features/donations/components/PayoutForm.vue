<script setup>
// Yechish formasi.
//
// 🔴 Karta raqami faqat shu komponentning refʼida turadi: localStorage, URL
// va konsolga yozilmaydi, soʻrov ketgach (yoki sahifadan chiqilsa) oʻchadi.
// Amal qilish muddati, CVV va SMS kod hech qachon soʻralmaydi.
import { computed, onBeforeUnmount, ref } from 'vue'
import { toast } from 'vue-sonner'
import BaseModal from '@/shared/components/BaseModal.vue'
import { errCode, errText } from '@/shared/utils/apiError'
import { fmtSom } from '@/shared/utils/money'
import { payoutsApi } from '../api/payouts.api'

const props = defineProps({
  available: { type: Number, required: true },
  minAmount: { type: Number, required: true },
})
const emit = defineEmits(['done', 'stale'])

const amount = ref(0)
const card = ref('')
const holder = ref('')
const confirming = ref(false)
const busy = ref(false)
const error = ref('')
// Javob yoʻqolsa, qayta urinish ikkinchi soʻrov yaratmasin
let attemptKey = null

const amountView = computed(() => (amount.value ? fmtSom(amount.value) : ''))
const cardView = computed(() => card.value.replace(/(\d{4})(?=\d)/g, '$1 '))
const holderClean = computed(() => holder.value.trim().replace(/\s+/g, ' '))
const last4 = computed(() => card.value.slice(-4))

function onAmount(e) {
  amount.value = Number(e.target.value.replace(/\D/g, '').slice(0, 10)) || 0
  e.target.value = amountView.value
  attemptKey = null
}
function onCard(e) {
  card.value = e.target.value.replace(/\D/g, '').slice(0, 16)
  e.target.value = cardView.value
  attemptKey = null
}
function luhnOk(d) {
  let sum = 0
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i])
    if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2
    sum += n
  }
  return sum % 10 === 0
}
// Ogohlantiradi, lekin toʻxtatmaydi: ayrim kartalar bu tekshiruvga mos kelmaydi
const cardSuspect = computed(() => card.value.length === 16 && !luhnOk(card.value))

const amountError = computed(() => {
  if (!amount.value) return ''
  if (amount.value < props.minAmount) return `Eng kam summa: ${fmtSom(props.minAmount)} soʻm.`
  if (amount.value > props.available) return `Hozir yechish mumkin: ${fmtSom(props.available)} soʻm.`
  return ''
})
const holderBad = computed(() => holderClean.value.length > 0 && !/^[^\d]{3,80}$/.test(holderClean.value))
const ready = computed(() =>
  amount.value > 0 && !amountError.value && card.value.length === 16 &&
  holderClean.value.length >= 3 && !holderBad.value,
)

function wipe() {
  card.value = ''
  holder.value = ''
  attemptKey = null
}
function review() {
  if (!ready.value) return
  error.value = ''
  confirming.value = true
}
async function send() {
  busy.value = true
  error.value = ''
  attemptKey ||= crypto.randomUUID()
  try {
    await payoutsApi.create(
      { amount: amount.value, cardNumber: card.value, cardHolder: holderClean.value },
      attemptKey,
    )
    confirming.value = false
    amount.value = 0
    wipe()
    toast.success('Soʻrov yuborildi')
    emit('done')
  } catch (e) {
    error.value = errText(e, 'Yuborilmadi. Internetni tekshirib, qayta urining.')
    // Balans yoki shartlar oʻzgargan — yangisini olamiz
    if (['payout_open_exists', 'payout_insufficient', 'payout_below_min', 'payouts_disabled'].includes(errCode(e))) {
      confirming.value = false
      toast.error(error.value)
      emit('stale')
    }
  } finally {
    busy.value = false
  }
}
onBeforeUnmount(wipe)
</script>

<template>
  <form class="pf" autocomplete="off" data-test="payout-form" @submit.prevent="review">
    <div class="f">
      <label for="pf-amount">Summa, soʻm</label>
      <div class="row">
        <input
          id="pf-amount" class="inp" :value="amountView" type="text" inputmode="numeric" autocomplete="off"
          :placeholder="fmtSom(minAmount)" :aria-invalid="!!amountError" data-test="payout-amount" @input="onAmount"
        />
        <button type="button" class="all" data-test="payout-all" @click="amount = available; attemptKey = null">Hammasi</button>
      </div>
      <p v-if="amountError" class="err">{{ amountError }}</p>
    </div>

    <div class="f">
      <label for="pf-card">Karta raqami</label>
      <input
        id="pf-card" class="inp card" :value="cardView" type="text" inputmode="numeric" autocomplete="off"
        placeholder="0000 0000 0000 0000" data-test="payout-card" @input="onCard"
      />
      <p v-if="cardSuspect" class="warn">Raqam xato terilgan boʻlishi mumkin. Qayta tekshiring.</p>
      <p v-else class="note">Faqat raqamning oʻzi kerak. Muddat, CVV yoki SMS kod soʻralmaydi.</p>
    </div>

    <div class="f">
      <label for="pf-holder">Karta egasining ismi</label>
      <input
        id="pf-holder" v-model="holder" class="inp" type="text" maxlength="80" autocomplete="off"
        placeholder="Kartada yozilganidek" data-test="payout-holder" @input="attemptKey = null"
      />
      <p v-if="holderBad" class="err">Ism harflar bilan, kamida 3 belgi boʻlsin.</p>
    </div>

    <button class="go" :disabled="!ready" data-test="payout-review">Davom etish</button>

    <BaseModal v-if="confirming" title="Soʻrovni tekshiring" :busy="busy" @close="confirming = false" @submit="send">
      <dl class="sum" data-test="payout-confirm">
        <div><dt>Summa</dt><dd>{{ fmtSom(amount) }} soʻm</dd></div>
        <div><dt>Karta</dt><dd>oxiri {{ last4 }}</dd></div>
        <div><dt>Egasi</dt><dd>{{ holderClean }}</dd></div>
      </dl>
      <p v-if="cardSuspect" class="warn">Karta raqami xato terilgan boʻlishi mumkin.</p>
      <p class="note">Notoʻgʻri kartaga ketgan pulni qaytarish qiyin.</p>
      <p v-if="error" class="err" role="alert">{{ error }}</p>
      <template #actions="{ close }">
        <button type="button" :disabled="busy" @click="close">Tahrirlash</button>
        <button type="submit" class="main" :disabled="busy" data-test="payout-send">
          {{ busy ? 'Yuborilmoqda…' : 'Soʻrov yuborish' }}
        </button>
      </template>
    </BaseModal>
  </form>
</template>

<style scoped>
.pf { display: flex; flex-direction: column; gap: 14px; }
.f { display: flex; flex-direction: column; gap: 5px; }
label { font-size: 0.85rem; font-weight: 700; color: var(--c-text-dim); }
.row { display: flex; gap: 8px; }
.row .inp { flex: 1; }
.inp { width: 100%; min-width: 0; height: 46px; padding: 0 14px; border-radius: 12px; font-size: 1rem; background: rgba(6, 13, 26, 0.7); border: 1px solid var(--glass-border); color: var(--c-text); }
.inp:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 1px; }
.inp.card { font-variant-numeric: tabular-nums; letter-spacing: 0.04em; }
.all { padding: 0 16px; border-radius: 12px; font-weight: 700; color: var(--c-accent); background: rgba(0, 212, 255, 0.1); border: 1px solid rgba(0, 212, 255, 0.4); }
.go { height: 48px; border-radius: 12px; font-weight: 800; background: var(--c-accent); color: var(--c-bg-base); }
.go:disabled { opacity: 0.45; }
.all:focus-visible, .go:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.note { font-size: 0.78rem; color: var(--c-text-dim); }
.warn { font-size: 0.8rem; color: #ffc25c; }
.err { font-size: 0.8rem; color: #ff8a8a; }
.sum { display: flex; flex-direction: column; gap: 8px; }
.sum > div { display: flex; justify-content: space-between; gap: 16px; }
.sum dt { color: var(--c-text-dim); }
.sum dd { font-weight: 800; text-align: end; overflow-wrap: anywhere; }
</style>
