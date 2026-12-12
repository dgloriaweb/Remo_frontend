<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  kind: { type: String, default: 'generic' },
  title: { type: String, default: 'Hiba történt' },
  icon: { type: String, default: '⚠️' },
  description: { type: String, default: 'A műveletet nem sikerült végrehajtani.' },
  details: { type: String, default: '' },
})

const emit = defineEmits(['update:open'])
const show_details = ref(false)

watch(() => props.open, (open) => {
  if (!open) show_details.value = false
})

function close() {
  emit('update:open', false)
}
</script>

<template>
  <div v-if="open" class="error-modal-backdrop" @click.self="close">
    <section class="error-modal" :class="`error-modal--${kind}`" role="dialog" aria-modal="true" :aria-label="title">
      <button class="error-modal-close" type="button" aria-label="Bezárás" @click="close">×</button>
      <div class="error-modal-heading">
        <span class="error-modal-icon" aria-hidden="true">{{ icon }}</span>
        <h2>{{ title }}</h2>
      </div>
      <p class="error-modal-description">{{ description }}</p>
      <button
        v-if="details"
        class="error-modal-more"
        type="button"
        :aria-expanded="show_details"
        @click="show_details = !show_details"
      >
        {{ show_details ? 'Kevesebb…' : 'További részletek…' }}
      </button>
      <pre v-if="show_details" class="error-modal-details text-error">{{ details }}</pre>
    </section>
  </div>
</template>
