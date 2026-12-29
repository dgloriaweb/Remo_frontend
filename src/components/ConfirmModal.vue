<script setup>
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import { interface_language, translate } from '../lib/translations.js'

const id = useId()
const dialog = ref(null)
const prompt = ref(null)

function confirm({ title, message, details, label, type }) {
  if (prompt.value) return Promise.resolve(false)
  return new Promise(resolve => {
    prompt.value = { title, message, details: details?.trim(), label, type, resolve }
  })
}

function finish(confirmed) {
  prompt.value?.resolve(confirmed)
  prompt.value = null
}

watch(dialog, element => element?.showModal())
onBeforeUnmount(() => finish(false))
defineExpose({ confirm })
</script>

<template>
  <dialog v-if="prompt" ref="dialog" class="confirm-modal" :data-type="prompt.type" :aria-labelledby="id"
    :aria-describedby="id + '-message'" @close="finish($event.target.returnValue === 'confirm')">
    <h2 :id="id">
      <svg v-if="prompt.type" viewBox="0 0 24 24" role="img">
        <template v-if="prompt.type === 'warning'">
          <title>{{ translate('modal_warning', 'Warning', interface_language) }}</title>
          <path d="M12 2 23 21H1Z" fill="currentColor" />
          <path d="M12 9v5m0 3v.25" class="warning-mark" />
        </template>
        <template v-else>
          <title>{{ prompt.type === 'success' ? translate('modal_success', 'Success', interface_language) : translate('modal_error', 'Error', interface_language) }}</title>
          <circle cx="12" cy="12" r="10" />
          <path :d="prompt.type === 'success' ? 'M7 12l3 3 7-7' : 'M8 8l8 8M16 8l-8 8'" />
        </template>
      </svg>
      {{ prompt.title }}
    </h2>
    <p :id="id + '-message'">{{ prompt.message }}</p>
    <details v-if="prompt.details">
      <summary>{{ translate('modal_read_more', 'Read more…', interface_language) }}</summary>
      <p>{{ prompt.details }}</p>
    </details>
    <form method="dialog">
      <button class="btn btn-secondary" value="cancel" autofocus>
        {{ translate('modal_cancel', 'Cancel', interface_language) }}
      </button>
      <button class="btn btn-primary" value="confirm">{{ prompt.label }}</button>
    </form>
  </dialog>
</template>
