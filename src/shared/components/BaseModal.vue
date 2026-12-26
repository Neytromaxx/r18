<script setup>
// Oddiy oyna: Esc va fon bosilganda yopiladi, ochilganda fokus ichkariga oʻtadi.
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  busy: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'submit'])
const box = ref(null)
let opener = null

function close() { if (!props.busy) emit('close') }
function onKey(e) { if (e.key === 'Escape') close() }

onMounted(async () => {
  opener = document.activeElement
  window.addEventListener('keydown', onKey)
  await nextTick()
  box.value?.querySelector('input, select, textarea, button')?.focus()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  opener?.focus?.()
})
</script>

<template>
  <Teleport to="body">
    <div class="bm-bg" @click.self="close">
      <form ref="box" class="bm" role="dialog" aria-modal="true" :aria-label="title" @submit.prevent="emit('submit')">
        <h2>{{ title }}</h2>
        <slot />
        <div class="bm-row"><slot name="actions" :close="close" /></div>
      </form>
    </div>
  </Teleport>
</template>

<style scoped>
.bm-bg { position: fixed; inset: 0; z-index: var(--z-modal); display: grid; place-items: center; padding: 16px; background: rgba(3, 8, 17, 0.74); }
.bm { width: min(100%, 420px); max-height: 90dvh; overflow-y: auto; padding: 20px; border-radius: var(--r-lg); background: #0a1830; border: 1px solid var(--glass-border); color: var(--c-text); display: flex; flex-direction: column; gap: 12px; }
h2 { font-size: 1.1rem; font-weight: 800; }
.bm-row { display: flex; gap: 8px; margin-top: 4px; }
.bm-row :slotted(button) { flex: 1; min-height: 44px; border-radius: 12px; font-weight: 700; background: rgba(89, 133, 189, 0.15); border: 1px solid var(--glass-border); color: var(--c-text); }
.bm-row :slotted(button.main) { background: var(--c-accent); border-color: transparent; color: var(--c-bg-base); }
.bm-row :slotted(button:disabled) { opacity: 0.5; }
.bm-row :slotted(button:focus-visible) { outline: 2px solid var(--c-accent); outline-offset: 2px; }
</style>
