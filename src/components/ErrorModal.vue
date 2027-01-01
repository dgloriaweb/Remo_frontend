<script setup>
import { interface_language, translate } from '../lib/translations.js'
import { ref, watch } from 'vue'

const text = (key, fallback) => translate(key, fallback, interface_language.value)
const props = defineProps({
  open: { type: Boolean, default: false },
  kind: { type: String, default: 'generic' },
  title: { type: String, default: '' },
  icon: { type: String, default: '⚠️' },
  description: { type: String, default: '' },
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
    <section class="error-modal" :class="`error-modal--${kind}`" role="dialog" aria-modal="true" :aria-label="title || text('modal_error', 'Error')">
      <button class="error-modal-close" type="button" :aria-label="text('close', 'Close')" @click="close">×</button>
      <div class="error-modal-heading">
        <span class="error-modal-icon" aria-hidden="true">{{ icon }}</span>
        <h2>{{ title || text('modal_error', 'Error') }}</h2>
      </div>
      <p class="error-modal-description">{{ description || text('modal_error_description', 'The operation failed.') }}</p>
      <button
        v-if="details"
        class="error-modal-more"
        type="button"
        :aria-expanded="show_details"
        @click="show_details = !show_details"
      >
        {{ show_details ? text('close', 'Close') : text('modal_read_more', 'Read more…') }}
      </button>
      <pre v-if="show_details" class="error-modal-details text-error">{{ details }}</pre>
    </section>
  </div>
</template>
