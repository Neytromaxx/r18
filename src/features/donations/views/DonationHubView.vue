<script setup>
// Donat hub — pastki "Donatlar" tab ichidagi boʻlimlar:
//   Yuborilganlar · Kelgan · Daromad (strimerga) · Top
//
// Hamyon (toʻldirish) va hamyondan yuborish mydonation da YOʻQ: hamyon
// orqali donat huquqiy sabab bilan yopiq. Donat faqat streamer
// sahifasidan, karta (Payme) orqali.
import { computed, ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import SentDonations from '../components/SentDonations.vue'
import ReceivedDonations from '../components/ReceivedDonations.vue'
import EarningsPanel from '../components/EarningsPanel.vue'
import TopDonors from '../components/TopDonors.vue'
import { streamerApi } from '@/features/streamer/api/streamer.api'

const route = useRoute()
const isStreamer = ref(false)
const ALL = [
  { key: 'sent', label: 'Yuborilganlar', icon: 'fa-solid fa-paper-plane' },
  { key: 'received', label: 'Kelgan', icon: 'fa-solid fa-inbox' },
  { key: 'earnings', label: 'Daromad', icon: 'fa-solid fa-sack-dollar', streamer: true },
  { key: 'top', label: 'Top', icon: 'fa-solid fa-ranking-star' },
]
const tabs = computed(() => ALL.filter((t) => !t.streamer || isStreamer.value))
const active = ref('sent')

// Standart tab: streamerga "Kelgan", qolganlarga "Yuborilganlar"
onMounted(async () => {
  try {
    const { data } = await streamerApi.me()
    if (!data) return
    isStreamer.value = true
    active.value = route.query.tab === 'earnings' ? 'earnings' : 'received'
  } catch { /* streamer emas */ }
})
</script>

<template>
  <div class="hub">
    <header class="hub-head">
      <h1>Donat</h1>
    </header>

    <div class="subtabs">
      <button
        v-for="t in tabs"
        :key="t.key"
        class="subtab"
        :class="{ active: active === t.key }"
        :data-test="`tab-${t.key}`"
        @click="active = t.key"
      >
        <i :class="t.icon"></i>
        <span>{{ t.label }}</span>
      </button>
    </div>

    <div class="panel">
      <SentDonations v-if="active === 'sent'" />
      <ReceivedDonations v-else-if="active === 'received'" />
      <EarningsPanel v-else-if="active === 'earnings'" />
      <TopDonors v-else-if="active === 'top'" />
    </div>
  </div>
</template>

<style scoped>
.hub {
  max-width: 560px;
  margin: 0 auto;
  padding: 16px 16px 110px;   /* pastda tab bar uchun joy */
}
.hub-head h1 { font-size: 1.5rem; font-weight: 900; margin-bottom: 12px; }
.subtabs {
  display: flex;
  gap: 4px;
  margin-bottom: 16px;
  overflow-x: auto;
}
.subtab {
  flex: 1 0 auto;
  min-width: 66px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 9px 6px;
  border-radius: 12px;
  background: rgba(6, 13, 26, 0.4);
  border: 1px solid var(--glass-border, rgba(89, 133, 189, 0.25));
  color: var(--c-text-dim, #9fb2c8);
  font-size: var(--fs-xs, 0.72rem);
  font-weight: 700;
}
.subtab i { font-size: 16px; }
.subtab.active {
  color: var(--c-accent, #00d4ff);
  border-color: rgba(0, 212, 255, 0.5);
  background: rgba(0, 212, 255, 0.1);
  box-shadow: var(--led-glow-sm, 0 0 10px rgba(0, 212, 255, 0.3));
}
</style>
