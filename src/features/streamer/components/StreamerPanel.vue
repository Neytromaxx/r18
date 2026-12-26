<script setup>
// Streamer arizasi va kabineti. Profil boʻlmasa — ariza formasi; boʻlsa —
// ariza holati, sozlamalar va overlay URL (OBS browser-source uchun).
//
// Tasdiqlangan strimerda nom, havola va alert fayllari darhol oʻzgarmaydi:
// yangi qiymat moderatorda (`profile.pending`), ommada eskisi turadi. Forma
// shuning uchun YANGI qiymatlar bilan toʻldiriladi — aks holda boshqa
// sozlamani saqlash kutayotgan oʻzgarishni bekor qilardi.
import { ref, computed, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import { CONSENT_READY, CONSENT_VERSION } from '@/shared/constants/legal'
import { errFields, errText } from '@/shared/utils/apiError'
import ReviewStatus from './ReviewStatus.vue'
import { streamerApi, STREAM_PLATFORMS } from '../api/streamer.api'
import { useAuthStore } from '@/features/auth/store/auth.store'

const auth = useAuthStore()
const loading = ref(false)
const profile = ref(null)
const name = ref('')
const links = ref({})
const settings = ref({
  min_amount: 5000,
  alert_duration: 8,
  show_amount: true,
  show_message: true,
  sound_enabled: true,
  sound_duration: 0,        // 0 = alert davomiyligi bilan teng
  tts_enabled: false,
  tts_max_chars: 200,
  tts_max_repeat: 5,
  tts_lang: 'auto',
})
const tiers = ref([])              // [{ min_amount, url, label }]
const uploadingTier = ref(-1)
const busy = ref(false)
const consent = ref(false)
const errors = ref({})             // { display_name: '…', 'links.youtube': '…' }

const status = computed(() => profile.value?.status || null)
const suspended = computed(() => status.value === 'suspended')
// Eski profil: havola yoki rozilik yoʻq — moderator uni tasdiqlay olmaydi
const incomplete = computed(() => status.value === 'pending' && (
  !profile.value.consent_version || !Object.keys(profile.value.links || {}).length
))
const needsSubmit = computed(() => !profile.value || status.value === 'rejected' || incomplete.value)
const needsConsent = computed(() => CONSENT_READY && status.value === 'approved'
  && profile.value.consent_version !== CONSENT_VERSION)

// Moderatorda turgan oʻzgarishlar: nima kutmoqda va hozir ommada nima
const waiting = computed(() => {
  const p = profile.value
  const w = p?.pending
  if (!w) return []
  const rows = []
  if (w.display_name) rows.push({ what: `Nom: ${w.display_name}`, live: `Ommada hozir: ${p.display_name}` })
  if (w.nickname) rows.push({ what: `Nik: ${w.nickname}`, live: 'Ommada eski nikingiz koʻrinmoqda' })
  if ('avatar_url' in w) rows.push({ what: 'Avatar', live: 'Ommada eski avataringiz koʻrinmoqda' })
  if (w.links) {
    const live = Object.values(p.links || {}).map((u) => String(u).replace(/^https?:\/\/(www\.)?/i, ''))
    rows.push({ what: 'Kanal havolalari', live: `Ommada hozir: ${live.join(', ') || 'yoʻq'}` })
  }
  if (w.tiers) rows.push({ what: 'Summa uchun ovoz va rasmlar', live: 'Efirda hozircha avvalgilari chiqadi' })
  return rows
})

const overlayUrl = computed(() => {
  if (!profile.value?.overlay_token) return ''
  return `${window.location.origin}/overlay/${profile.value.overlay_token}`
})
const publicUrl = computed(() => {
  const pid = auth.user?.public_id
  return pid ? `${window.location.origin}/s/${pid}` : ''
})

async function load() {
  loading.value = true
  try {
    const { data } = await streamerApi.me()
    profile.value = data || null
    if (data) fill(data)
  } catch {
    profile.value = null
  } finally {
    loading.value = false
  }
}

function fill(data) {
  const w = data.pending || {}
  name.value = w.display_name ?? data.display_name
  links.value = { ...(w.links ?? data.links ?? {}) }
  const s = data.settings || {}
  settings.value = { ...settings.value, ...s }
  const list = w.tiers ?? s.sound_tiers
  tiers.value = Array.isArray(list) ? list.map((t) => ({ ...t })) : []
}

// Bo'sh linklarni tashlab yuboramiz
function cleanLinks() {
  const out = {}
  for (const [k, v] of Object.entries(links.value)) {
    if (v && v.trim()) out[k] = v.trim()
  }
  return out
}

function cleanSettings() {
  // Daraja ovoz YOKI media bo'lsa saqlanadi (faqat rasmli, ovozsiz alert ham mumkin)
  const cleanTiers = tiers.value
    .filter((t) => (t.url || t.media_url) && Number(t.min_amount) > 0)
    .map((t) => ({
      min_amount: Number(t.min_amount),
      url: t.url || '',
      start_at: Number(t.start_at) || 0,
      media_url: t.media_url || '',
      label: (t.label || '').trim(),
    }))
  return {
    min_amount: Number(settings.value.min_amount) || 5000,
    alert_duration: Number(settings.value.alert_duration) || 8,
    show_amount: !!settings.value.show_amount,
    show_message: !!settings.value.show_message,
    sound_enabled: !!settings.value.sound_enabled,
    sound_duration: Number(settings.value.sound_duration) || 0,
    tts_enabled: !!settings.value.tts_enabled,
    tts_max_chars: Number(settings.value.tts_max_chars) || 200,
    tts_max_repeat: Number(settings.value.tts_max_repeat) || 5,
    tts_lang: settings.value.tts_lang || 'auto',
    sound_tiers: cleanTiers,
  }
}

function showError(e) {
  const msg = errText(e)
  errors.value = Object.fromEntries(errFields(e).map((f) => [f, msg]))
  toast.error(msg)
}

// Ariza: birinchi marta, rad etilgandan keyin yoki eski profilni toʻldirib
async function submitApplication() {
  errors.value = {}
  const list = cleanLinks()
  if (name.value.trim().length < 2) errors.value.display_name = 'Nom kamida 2 belgi boʻlsin.'
  if (!Object.keys(list).length) errors.value.links = 'Kamida bitta kanal havolasini kiriting.'
  if (!consent.value) errors.value.consent_version = 'Davom etish uchun rozilik kerak.'
  if (Object.keys(errors.value).length) return
  busy.value = true
  try {
    const { data } = await streamerApi.apply({
      displayName: name.value.trim(),
      links: list,
      settings: profile.value ? cleanSettings() : null,
      consentVersion: CONSENT_VERSION,
    })
    profile.value = data
    fill(data)
    consent.value = false
    toast.success('Ariza yuborildi')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (e) {
    showError(e)
  } finally {
    busy.value = false
  }
}

async function saveProfile() {
  errors.value = {}
  busy.value = true
  try {
    const { data } = await streamerApi.updateProfile({
      // Toʻxtatilgan strimer faqat sozlamalarini oʻzgartira oladi
      displayName: suspended.value ? null : name.value.trim(),
      links: suspended.value ? null : cleanLinks(),
      settings: cleanSettings(),
    })
    profile.value = data
    fill(data)
    if (data.pending) toast.success('Saqlandi. Koʻrib chiqiladigan oʻzgarishlar yuqorida.')
    else if (needsSubmit.value) toast.success('Saqlandi. Endi arizani yuboring.')
    else toast.success('Saqlandi')
  } catch (e) {
    showError(e)
  } finally {
    busy.value = false
  }
}

async function acceptRules() {
  busy.value = true
  try {
    profile.value = (await streamerApi.renewConsent(CONSENT_VERSION)).data
    consent.value = false
    toast.success('Rozilik saqlandi')
  } catch (e) {
    toast.error(errText(e))
  } finally {
    busy.value = false
  }
}

function copyPublic() {
  navigator.clipboard?.writeText(publicUrl.value)
    .then(() => toast.success('Havola nusxalandi'))
    .catch(() => toast.error('Nusxalab bo\'lmadi'))
}

// ── Ovoz darajalari (summa uchun musiqa) ──
function addTier() {
  tiers.value.push({ min_amount: 10000, url: '', start_at: 0, media_url: '', label: '' })
}
function removeTier(i) {
  tiers.value.splice(i, 1)
}
async function uploadTierAudio(i, e) {
  const f = e.target.files?.[0]
  e.target.value = ''
  if (!f) return
  if (!f.type.startsWith('audio/')) { toast.error('Faqat audio'); return }
  if (f.size > 10 * 1024 * 1024) { toast.error('Audio juda katta (maks 10 MB)'); return }
  uploadingTier.value = i
  try {
    const { data } = await streamerApi.uploadAudio(f)
    tiers.value[i].url = data?.url || ''
    if (!tiers.value[i].label) tiers.value[i].label = f.name.replace(/\.[^.]+$/, '')
    toast.success('Audio yuklandi')
  } catch (err) {
    toast.error(err.response?.data?.detail || 'Yuklanmadi')
  } finally {
    uploadingTier.value = -1
  }
}
// Alert uchun rasm/GIF (yoki tashqi video URL) — daraja bo'yicha
const uploadingMedia = ref(-1)
async function uploadTierMedia(i, e) {
  const f = e.target.files?.[0]
  e.target.value = ''
  if (!f) return
  if (!f.type.startsWith('image/')) { toast.error('Faqat rasm yoki GIF'); return }
  if (f.size > 5 * 1024 * 1024) { toast.error('Rasm juda katta (maks 5 MB)'); return }
  uploadingMedia.value = i
  try {
    const { data } = await streamerApi.uploadMedia(f)
    tiers.value[i].media_url = data?.url || ''
    toast.success('Media yuklandi')
  } catch (err) {
    toast.error(err.response?.data?.detail || 'Yuklanmadi')
  } finally {
    uploadingMedia.value = -1
  }
}
function clearTierMedia(i) {
  tiers.value[i].media_url = ''
}

function testTier(t) {
  if (!t.url) return
  try { new Audio(t.url).play() } catch { /* ignore */ }
}

const PLATFORMS = STREAM_PLATFORMS

async function regenerate() {
  busy.value = true
  try {
    const { data } = await streamerApi.regenerateToken()
    profile.value = data
    toast.success('Overlay havolasi yangilandi')
  } catch (e) {
    toast.error(e.response?.data?.error?.message || 'Xatolik')
  } finally {
    busy.value = false
  }
}

function copyOverlay() {
  navigator.clipboard?.writeText(overlayUrl.value)
    .then(() => toast.success('Havola nusxalandi'))
    .catch(() => toast.error('Nusxalab bo\'lmadi'))
}

onMounted(load)
</script>

<template>
  <div class="streamer">
    <div v-if="loading" class="muted">Yuklanmoqda…</div>

    <template v-else>
      <!-- Streamer emas — ariza -->
      <div v-if="!profile" class="intro">
        <div class="ic"><i class="fa-solid fa-video"></i></div>
        <h3>Streamer boʻling</h3>
        <p>Donatlaringiz jonli efirda OBS overlay orqali koʻrsatiladi. Arizangizni moderator koʻrib chiqadi.</p>
      </div>
      <ReviewStatus v-else :profile="profile" :incomplete="incomplete" />

      <section v-if="waiting.length" class="wait" data-test="pending-changes">
        <h2><i class="fa-solid fa-clock"></i> Koʻrib chiqilayotgan oʻzgarishlar</h2>
        <p v-for="w in waiting" :key="w.what"><b>{{ w.what }}</b><span>{{ w.live }}</span></p>
      </section>

      <section v-if="needsConsent" class="wait">
        <h2>Qoidalar yangilandi</h2>
        <p class="inline"><RouterLink to="/legal/offer">Ommaviy oferta</RouterLink> va <RouterLink to="/legal/rules">taqiqlangan kontent</RouterLink> qoidalarini oʻqib, roziligingizni tasdiqlang.</p>
        <button class="btn-mini" :disabled="busy" @click="acceptRules">Oʻqidim, roziman</button>
      </section>

      <label class="lbl" for="sp-name">Koʻrsatiladigan nom</label>
      <input
        id="sp-name" v-model="name" type="text" maxlength="80" class="inp" :disabled="suspended"
        placeholder="Masalan: EpsilonKing" data-test="display-name"
      />
      <p v-if="errors.display_name" class="err" data-test="err-name">{{ errors.display_name }}</p>

      <label class="lbl">Kanal havolalari</label>
      <p class="hint">Kamida bittasi kerak. Moderator kanalingizni shu orqali tekshiradi, tomoshabinlar esa donat sahifangizda koʻradi.</p>
      <div class="links">
        <div v-for="pf in PLATFORMS" :key="pf.key">
          <div class="link-row">
            <span class="link-ic" :style="{ color: pf.color }"><i :class="pf.icon"></i></span>
            <input
              v-model="links[pf.key]"
              type="url"
              :placeholder="pf.label + ' havolasi'"
              :aria-label="pf.label + ' havolasi'"
              :disabled="suspended"
              :data-test="`link-${pf.key}`"
              class="inp"
            />
          </div>
          <p v-if="errors[`links.${pf.key}`]" class="err in">{{ errors[`links.${pf.key}`] }}</p>
        </div>
      </div>
      <p v-if="errors.links" class="err" data-test="err-links">{{ errors.links }}</p>

      <template v-if="needsSubmit">
        <label class="toggle consent">
          <input v-model="consent" type="checkbox" data-test="consent-check" />
          <span><RouterLink to="/legal/offer" target="_blank">Ommaviy oferta</RouterLink> va <RouterLink to="/legal/rules" target="_blank">taqiqlangan kontent</RouterLink> qoidalarini oʻqidim va roziman</span>
        </label>
        <p v-if="errors.consent_version" class="err">{{ errors.consent_version }}</p>
        <button class="btn-primary" :disabled="busy" data-test="apply" @click="submitApplication">
          {{ busy ? 'Yuborilmoqda…' : status === 'rejected' ? 'Arizani qayta yuborish' : 'Ariza yuborish' }}
        </button>
      </template>
    </template>

    <!-- Overlay va sozlamalar: tasdiqdan oldin ham tayyorlab qoʻyish mumkin -->
    <template v-if="!loading && profile">
      <label class="lbl">Donat sozlamalari</label>
      <div class="settings">
        <div class="set-row">
          <span class="set-lbl">Minimal summa (soʻm)</span>
          <input v-model.number="settings.min_amount" type="number" min="1000" step="1000" class="inp num" />
        </div>
        <div class="set-row">
          <span class="set-lbl">Alert davomiyligi (sek)</span>
          <input v-model.number="settings.alert_duration" type="number" min="3" max="30" class="inp num" />
        </div>
        <label class="toggle">
          <input v-model="settings.show_amount" type="checkbox" />
          <span>Summani koʻrsatish</span>
        </label>
        <label class="toggle">
          <input v-model="settings.show_message" type="checkbox" />
          <span>Xabarni koʻrsatish</span>
        </label>
        <label class="toggle">
          <input v-model="settings.sound_enabled" type="checkbox" />
          <span>Ovozli signal (default "ding")</span>
        </label>
      </div>

      <!-- Summa uchun ovoz/musiqa -->
      <label class="lbl">Summa uchun ovoz/musiqa</label>
      <p class="hint">
        Masalan 10 000 → Akon - Ghetto. Eng mos (yuqori) daraja ijro etiladi.
        Uchinchi maydon — musiqa qaysi <b>sekunddan</b> boshlanishi (0 = boshidan).
        <i class="fa-regular fa-image"></i> tugmasi orqali shu darajaga <b>rasm/GIF</b>
        qoʻysangiz, alertda sikkacha oʻrniga oʻsha koʻrinadi (ism, summa va xabar joyida qoladi).
      </p>
      <div class="set-row">
        <span class="set-lbl">Musiqa davomiyligi (sek)</span>
        <input
          v-model.number="settings.sound_duration"
          type="number"
          min="0"
          max="120"
          class="inp num"
          placeholder="0"
        />
      </div>
      <p class="hint">
        <b>0</b> — alert davomiyligi bilan teng ({{ settings.alert_duration || 8 }} sek).
        Boshqa qiymat kiritilsa, musiqa oʻsha sekunddan keyin ohista pasayib toʻxtaydi.
      </p>
      <div class="tiers">
        <div v-for="(t, i) in tiers" :key="i" class="tier">
          <input v-model.number="t.min_amount" type="number" min="1000" step="1000" class="inp num" placeholder="summa" />
          <input v-model="t.label" type="text" maxlength="80" class="inp" placeholder="Nomi (ixtiyoriy)" />
          <input
            v-model.number="t.start_at"
            type="number"
            min="0"
            max="3600"
            class="inp num"
            placeholder="0 sek"
            title="Musiqa qaysi sekunddan boshlansin (0 = boshidan)"
          />
          <label class="btn-mini" :class="{ ok: t.url }" title="Audio yuklash">
            <i v-if="uploadingTier === i" class="fa-solid fa-spinner fa-spin"></i>
            <i v-else :class="t.url ? 'fa-solid fa-check' : 'fa-solid fa-upload'"></i>
            <input type="file" accept="audio/*" class="hidden" @change="(e) => uploadTierAudio(i, e)" />
          </label>
          <button v-if="t.url" class="btn-mini" @click="testTier(t)" title="Tinglash"><i class="fa-solid fa-play"></i></button>
          <!-- Alert uchun rasm/GIF -->
          <label class="btn-mini" :class="{ ok: t.media_url }" title="Rasm/GIF yuklash">
            <i v-if="uploadingMedia === i" class="fa-solid fa-spinner fa-spin"></i>
            <i v-else :class="t.media_url ? 'fa-solid fa-image' : 'fa-regular fa-image'"></i>
            <input type="file" accept="image/*" class="hidden" @change="(e) => uploadTierMedia(i, e)" />
          </label>
          <button v-if="t.media_url" class="btn-mini danger" @click="clearTierMedia(i)" title="Rasmni olib tashlash"><i class="fa-solid fa-xmark"></i></button>
          <button class="btn-mini danger" @click="removeTier(i)" title="Oʻchirish"><i class="fa-solid fa-trash"></i></button>
        </div>
        <button class="btn-add" @click="addTier"><i class="fa-solid fa-plus"></i> Daraja qoʻshish</button>
      </div>
      <p v-if="errors.sound_tiers" class="err">{{ errors.sound_tiers }}</p>

      <!-- TTS: xabarni ovoz bilan o'qish -->
      <label class="lbl">Xabarni ovoz bilan oʻqish (TTS)</label>
      <div class="settings">
        <label class="toggle">
          <input v-model="settings.tts_enabled" type="checkbox" />
          <span>Yoqish</span>
        </label>
        <div class="set-row">
          <span class="set-lbl">Maks belgilar (≤1000)</span>
          <input v-model.number="settings.tts_max_chars" type="number" min="0" max="1000" class="inp num" />
        </div>
        <div class="set-row">
          <span class="set-lbl">Bir xil harf limiti (spam)</span>
          <input v-model.number="settings.tts_max_repeat" type="number" min="2" max="20" class="inp num" />
        </div>
        <div class="set-row">
          <span class="set-lbl">Ovoz tili</span>
          <select v-model="settings.tts_lang" class="inp num">
            <option value="auto">Avto</option>
            <option value="ru">Ruscha</option>
            <option value="tr">Turkcha</option>
            <option value="en">Inglizcha</option>
          </select>
        </div>
        <p class="hint">Server ovozi (Google TTS). Limitdan ortiq takror harflar (ъъъъъъ) oʻqishda qisqartiriladi. Linklar oʻqilmaydi — overlayda platforma logosi koʻrinadi.</p>
      </div>

      <button class="btn-primary" :disabled="busy" @click="saveProfile">
        {{ busy ? '…' : 'Saqlash' }}
      </button>

      <label v-if="publicUrl" class="lbl">Donat sahifangiz</label>
      <p v-if="publicUrl && !profile.accepting_donations" class="hint" data-test="share-locked">
        {{ suspended ? 'Sahifa toʻxtatilgan, havolani hozir tarqatmang.' : 'Havola sahifangiz tasdiqlangach shu yerda chiqadi.' }}
      </p>
      <div v-else-if="publicUrl" class="overlay-box" data-test="share-link">
        <code>{{ publicUrl }}</code>
        <a class="btn-mini" :href="publicUrl" target="_blank" rel="noopener" title="Ochish"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        <button class="btn-mini" @click="copyPublic" title="Nusxa"><i class="fa-solid fa-copy"></i></button>
      </div>

      <label class="lbl">OBS overlay havolasi</label>
      <p class="hint">Bu havolani OBSʼda "Browser Source" sifatida qoʻshing. Donat kelganda ekranda alert chiqadi.</p>
      <div class="overlay-box">
        <code>{{ overlayUrl }}</code>
        <button class="btn-mini" @click="copyOverlay"><i class="fa-solid fa-copy"></i></button>
      </div>

      <button class="btn-ghost" :disabled="busy" @click="regenerate">
        <i class="fa-solid fa-rotate"></i> Havolani yangilash
      </button>
      <p class="warn">Yangilasangiz, eski havola ishlamay qoladi.</p>
    </template>
  </div>
</template>

<style scoped>
.streamer { display: flex; flex-direction: column; gap: 8px; }
.muted { color: var(--c-text-dim, #9fb2c8); text-align: center; padding: 20px; }
.intro { text-align: center; padding: 8px 0 16px; }
.intro .ic { width: 56px; height: 56px; margin: 0 auto 10px; border-radius: 50%; display: grid; place-items: center; font-size: 24px; color: var(--c-accent, #00d4ff); background: rgba(0, 212, 255, 0.12); border: 1px solid rgba(0, 212, 255, 0.4); }
.intro h3 { font-weight: 900; font-size: 1.2rem; }
.intro p { color: var(--c-text-dim, #9fb2c8); font-size: var(--fs-sm, 0.85rem); margin-top: 4px; }
.lbl { font-size: var(--fs-sm, 0.85rem); font-weight: 700; color: var(--c-text-dim, #9fb2c8); margin-top: 8px; }
.hint { font-size: var(--fs-xs, 0.72rem); color: var(--c-text-dim); }
.warn { font-size: var(--fs-xs, 0.72rem); color: var(--c-warning, #f59e0b); }
.inp { width: 100%; height: 44px; padding: 0 14px; border-radius: 10px; background: rgba(6, 13, 26, 0.6); border: 1px solid var(--glass-border, rgba(89,133,189,0.25)); color: var(--c-text, #eaf2ff); }
.row { display: flex; gap: 8px; }
.row .inp { flex: 1; min-width: 0; }
.links { display: flex; flex-direction: column; gap: 8px; }
.link-row { display: flex; align-items: center; gap: 10px; }
.link-ic { width: 28px; text-align: center; font-size: 18px; flex-shrink: 0; }
.link-row .inp { flex: 1; min-width: 0; }
.settings { display: flex; flex-direction: column; gap: 10px; padding: 12px; border-radius: 12px; background: rgba(6, 13, 26, 0.4); border: 1px solid var(--glass-border, rgba(89,133,189,0.25)); }
.set-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.set-lbl { font-size: var(--fs-sm, 0.85rem); color: var(--c-text, #eaf2ff); }
.inp.num { width: 120px; height: 40px; text-align: right; }
.toggle { display: flex; align-items: center; gap: 10px; font-size: var(--fs-sm, 0.85rem); cursor: pointer; }
.toggle input { width: 18px; height: 18px; accent-color: var(--c-accent, #00d4ff); }
.hidden { display: none; }
.tiers { display: flex; flex-direction: column; gap: 8px; }
.tier { display: flex; align-items: center; gap: 6px; }
.tier .num { width: 90px; flex-shrink: 0; }
.tier .inp:not(.num) { flex: 1; min-width: 0; }
.btn-mini.ok { color: var(--c-success, #22c55e); border-color: rgba(34,197,94,0.5); }
.btn-mini.danger { color: #ef4444; }
.btn-mini { display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.btn-add { height: 40px; border-radius: 10px; background: rgba(0, 212, 255, 0.08); border: 1px dashed var(--glass-border, rgba(89,133,189,0.35)); color: var(--c-accent, #00d4ff); font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 6px; }
.wait { padding: 12px 14px; border-radius: 14px; border: 1px dashed rgba(245, 158, 11, 0.5); display: flex; flex-direction: column; gap: 8px; font-size: 0.85rem; }
.wait h2 { font-size: 0.9rem; font-weight: 800; color: #ffc25c; }
.wait p { display: flex; flex-direction: column; overflow-wrap: anywhere; }
.wait p.inline { display: block; }
.wait span { color: var(--c-text-dim); font-size: 0.8rem; }
.wait a, .consent a { color: var(--c-accent); }
.err { font-size: 0.8rem; color: #ff8a8a; }
.err.in { padding: 4px 0 0 38px; }
.consent { margin-top: 12px; line-height: 1.4; }
.consent input { flex-shrink: 0; }
.inp:disabled { opacity: 0.55; }
.inp:focus-visible, .btn-primary:focus-visible, .btn-mini:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.overlay-box { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 10px; background: rgba(6, 13, 26, 0.6); border: 1px solid var(--glass-border); }
.overlay-box code { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--fs-xs, 0.72rem); color: var(--c-accent, #00d4ff); }
.btn-primary { height: 48px; margin-top: 12px; border-radius: 12px; background: var(--c-accent, #00d4ff); color: var(--c-bg-base, #04101f); font-weight: 800; border: none; }
.btn-primary:disabled { opacity: 0.5; }
.btn-mini { height: 44px; padding: 0 16px; border-radius: 10px; background: rgba(89, 133, 189, 0.15); border: 1px solid var(--glass-border); color: var(--c-text); font-weight: 700; flex-shrink: 0; }
.btn-ghost { height: 44px; margin-top: 12px; border-radius: 10px; background: rgba(89, 133, 189, 0.12); border: 1px solid var(--glass-border); color: var(--c-text-dim); display: flex; align-items: center; justify-content: center; gap: 8px; }
</style>
