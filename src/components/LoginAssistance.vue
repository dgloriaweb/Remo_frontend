<script setup>
import { computed, ref, watch } from 'vue'
import { auth_http } from '../lib/http.js'

const props = defineProps({ email: String, locked: Boolean })
const path = import.meta.env.VITE_AUTH_ASSISTANCE_PATH ?? '/login-assistance'
const open = ref(false)
const requested = defineModel('requested', { type: Boolean, required: true })
const sent = ref(false)
const busy = ref(false)
const error = ref(false)
const address = ref('')
const message = ref('')
const website = ref('')
const length = computed(() => Array.from(message.value.trim()).length)

watch(() => props.email, reset)
watch(() => props.locked, locked => {
  if (locked && address.value.toLowerCase() !== props.email.trim().toLowerCase()) reset()
})

function reset() {
  open.value = requested.value = sent.value = error.value = false
  address.value = message.value = website.value = ''
}

function toggle() {
  open.value = !open.value
  if (open.value) address.value = props.email
}

async function submit() {
  if (busy.value || sent.value) return
  const additional = requested.value
  if (additional && (length.value < 5 || length.value > 255)) return
  if (!additional && props.locked) address.value = props.email
  const email = address.value.trim().toLowerCase()
  if (!email) return

  const original = address.value
  busy.value = true
  error.value = false
  try {
    const payload = { email, company_website: website.value }
    if (additional) payload.message = message.value.trim()
    await auth_http.post(path, payload, { headers: { Accept: 'application/json' } })
    if (original !== address.value) return
    if (additional) sent.value = true
    else requested.value = true
    message.value = ''
  } catch {
    error.value = original === address.value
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
  <p v-if="locked && !requested">Please request assistance from an administrator to regain access.</p>
  <button v-if="locked && !requested" type="button" class="btn btn-secondary" :disabled="busy" @click="submit">
    {{ busy ? 'Requesting…' : 'Request Assistance' }}
  </button>
  <button v-if="!requested" class="help-link" type="button" :aria-expanded="open" aria-controls="login-assistance"
    :disabled="busy" @click="toggle">Having trouble signing in?</button>
  <form v-show="open || requested" id="login-assistance" @submit.prevent="submit">
    <div hidden>
      <input v-model="website" type="text" name="company_website" autocomplete="off" tabindex="-1" />
    </div>
    <template v-if="!requested">
      <p>Request help from an administrator. You don’t need your password.</p>
      <template v-if="!locked">
        <label class="form-field">
          <span>Account email</span>
          <input v-model.trim="address" class="form-control" type="email" autocomplete="email"
            maxlength="255" required :disabled="busy" />
        </label>
        <button class="btn btn-secondary" type="submit" :disabled="busy || !address">
          {{ busy ? 'Requesting…' : 'Request Assistance' }}
        </button>
      </template>
    </template>
    <p v-else-if="sent" role="status">Additional information received.</p>
    <template v-else>
      <label class="form-field">
        <span>Additional information <span class="text-error" aria-hidden="true">*</span></span>
        <span class="hint">Use 50–1,000 characters. Never include your password.</span>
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
