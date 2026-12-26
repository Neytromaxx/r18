<script setup>
// Strimer sahifasiga shikoyat. Kirish shart emas; yuborgan odam maʼlumoti
// strimerga koʻrinmaydi. Shikoyat sahifani oʻzi yopmaydi — moderator koʻradi.
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import BaseModal from '@/shared/components/BaseModal.vue'
import { errText } from '@/shared/utils/apiError'
import { streamerApi } from '../api/streamer.api'

const props = defineProps({ publicId: { type: String, required: true } })
const emit = defineEmits(['close'])

const CATEGORIES = [
  ['gambling', 'Qimor yoki tikish'],
  ['fraud', 'Firibgarlik'],
  ['drugs', 'Giyohvandlik'],
  ['adult', 'Kattalar uchun kontent'],
  ['extremism', 'Ekstremizm'],
  ['insult', 'Haqorat yoki tahdid'],
  ['other', 'Boshqa sabab'],
]
const category = ref('')
const comment = ref('')
const busy = ref(false)
const error = ref('')

async function send() {
  busy.value = true
  error.value = ''
  try {
    await streamerApi.report(props.publicId, category.value, comment.value.trim())
    toast.success('Shikoyat yuborildi. Moderator koʻrib chiqadi.')
    emit('close')
  } catch (e) {
    error.value = e.response?.status === 429
      ? 'Juda koʻp shikoyat yuborildi. Birozdan keyin urinib koʻring.'
      : errText(e, 'Yuborilmadi')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <BaseModal title="Shikoyat qilish" :busy="busy" @close="emit('close')" @submit="send">
    <label class="f">
      <span>Sabab</span>
      <select v-model="category" required data-test="report-category">
        <option value="" disabled>Tanlang</option>
        <option v-for="[k, l] in CATEGORIES" :key="k" :value="k">{{ l }}</option>
      </select>
    </label>
    <label class="f">
      <span>Izoh (ixtiyoriy)</span>
      <textarea v-model="comment" rows="3" maxlength="500" placeholder="Nima boʻlgani va qachon"></textarea>
    </label>
    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <template #actions="{ close }">
      <button type="button" :disabled="busy" @click="close">Bekor qilish</button>
      <button type="submit" class="main" :disabled="busy || !category" data-test="report-send">
        {{ busy ? 'Yuborilmoqda…' : 'Yuborish' }}
      </button>
    </template>
  </BaseModal>
</template>

<style scoped>
.f { display: flex; flex-direction: column; gap: 5px; font-size: 0.85rem; color: var(--c-text-dim); }
.f select, .f textarea { padding: 10px 12px; border-radius: 10px; font: inherit; color: var(--c-text); background: rgba(6, 13, 26, 0.75); border: 1px solid var(--glass-border); }
.f select option { background: #0a1830; }
.f textarea { resize: vertical; }
.f select:focus-visible, .f textarea:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 1px; }
.err { font-size: 0.82rem; color: #ff8a8a; }
</style>
