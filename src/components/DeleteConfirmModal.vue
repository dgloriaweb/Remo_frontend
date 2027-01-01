<script setup>
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { interface_language, translate } from '../lib/translations.js'
import WarningIcon from './WarningIcon.vue'

defineProps({
  title: { type: String, required: true },
  recordName: { type: String, required: true },
  description: { type: String, default: '' },
  busy: { type: Boolean, default: false },
})
const emit = defineEmits(['cancel', 'confirm'])
const id = useId()
const dialog = ref(null)

onMounted(() => dialog.value.showModal())
onBeforeUnmount(() => dialog.value.close())
</script>

<template>
  <dialog ref="dialog" class="confirm-modal" data-type="warning"
    :aria-labelledby="id" :aria-describedby="id + '-record'"
    @cancel.prevent="!busy && emit('cancel')">
    <h2 :id="id"><WarningIcon /> {{ title }}</h2>
    <p :id="id + '-record'"><strong>{{ recordName }}</strong></p>
    <div v-if="description" class="delete-description" tabindex="0">{{ description }}</div>
    <form method="dialog" @submit.prevent="!busy && emit('confirm')">
      <button type="button" class="btn btn-secondary" autofocus :disabled="busy" @click="emit('cancel')">
        {{ translate('modal_cancel', 'Cancel', interface_language) }}
      </button>
      <button type="submit" class="btn btn-danger" :disabled="busy">
        {{ busy ? translate('modal_deleting', 'Deleting…', interface_language) : translate('modal_delete', 'Delete', interface_language) }}
      </button>
    </form>
  </dialog>
</template>
