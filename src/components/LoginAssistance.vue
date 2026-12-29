<script setup>
import { computed, ref } from 'vue'
import { auth_http } from '../lib/http.js'

const props = defineProps({ email: String })
const emit = defineEmits(['unlocked'])
const path = import.meta.env.VITE_AUTH_ASSISTANCE_PATH
const requested = ref(false)
const sent = ref(false)
const busy = ref(false)
const error = ref(false)
const message = ref('')
const website = ref('')
const length = computed(() => Array.from(message.value.trim()).length)

async function submit() {
  if (busy.value || sent.value) return
  const additional = requested.value
  if (additional && (length.value < 5 || length.value > 255)) return
  const email = props.email.trim().toLowerCase()
  if (!email) return

  const original = props.email
  busy.value = true
  error.value = false
  try {
    const payload = { email, company_website: website.value }
    if (additional) payload.message = message.value.trim()
    const { data } = await auth_http.post(path, payload, { headers: { Accept: 'application/json' } })
    if (original !== props.email) return
    if (data?.details?.unlocked === true) {
      emit('unlocked', data.message)
      return
    }
    if (additional) sent.value = true
    else requested.value = true
    message.value = ''
  } catch {
    error.value = original === props.email
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div v-if="requested" role="status">
    <strong class="confirmation">Request received</strong>
    <p>If the account exists, an administrator will review it.</p>
  </div>
  <p v-if="!requested">Please request assistance from an administrator to regain access.</p>
  <button v-if="!requested" type="button" class="btn btn-secondary" :disabled="busy" @click="submit">
    {{ busy ? 'Requesting…' : 'Request Assistance' }}
  </button>
  <form v-if="requested" @submit.prevent="submit">
    <input v-model="website" type="text" name="company_website" autocomplete="off" tabindex="-1" hidden />
    <p v-if="sent" role="status">Additional information received.</p>
    <template v-else>
      <label class="form-field">
        <span>Additional information <span class="text-error" aria-hidden="true">*</span></span>
        <span class="hint">Use 5–255 characters. Never include your password.</span>
        <textarea v-model="message" class="form-control form-textarea" rows="4" name="message"
          minlength="5" maxlength="255" required :disabled="busy" />
      </label>
      <button class="btn btn-secondary" type="submit" :disabled="busy || length < 5 || length > 255">
        {{ busy ? 'Sending…' : 'Send additional information' }}
      </button>
    </template>
  </form>
  <p v-if="error" class="field-error" role="alert">Unable to submit your request. Please try again later.</p>
</template>
