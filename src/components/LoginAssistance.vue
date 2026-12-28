<script setup>
import { computed, ref, watch } from 'vue'
import { auth_http } from '../lib/http.js'

const props = defineProps({ email: String, locked: Boolean })
const path = import.meta.env.VITE_AUTH_ASSISTANCE_PATH ?? '/login-assistance'
const open = ref(false)
const requested = ref(false)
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
  if (open.value) {
    open.value = false
  } else {
    if (!requested.value) address.value = props.email
    open.value = true
  }
}

async function submit() {
  if (busy.value || sent.value) return
  const additional = requested.value
  if (additional && (length.value < 50 || length.value > 1000)) return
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
    open.value = true
    requested.value = true
    sent.value = additional
    message.value = ''
  } catch {
    error.value = original === address.value
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div v-if="locked" id="login-error" role="alert">
    <strong>Your account has been locked.</strong>
    <p>Please request assistance from an administrator to regain access.</p>
  </div>
  <button v-if="locked && !requested" type="button" class="btn btn-secondary" :disabled="busy" @click="submit">
    {{ busy ? 'Requesting…' : 'Request Assistance' }}
  </button>
  <button class="help-link" type="button" :aria-expanded="open" aria-controls="login-assistance"
    :disabled="busy" @click="toggle">Having trouble signing in?</button>
  <form v-show="open" id="login-assistance" @submit.prevent="submit">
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
      <p role="status">Request received. If the account exists, an administrator will review it.</p>
      <label class="form-field">
        <span>Additional information (optional)</span>
        <span class="hint">Use 50–1,000 characters. Never include your password.</span>
        <textarea v-model="message" class="form-control form-textarea" rows="4" name="message"
          minlength="50" maxlength="1000" required :disabled="busy" />
      </label>
      <button class="btn btn-secondary" type="submit" :disabled="busy || length < 50 || length > 1000">
        {{ busy ? 'Sending…' : 'Send additional information' }}
      </button>
    </template>
  </form>
  <p v-if="error" class="field-error" role="alert">Unable to submit your request. Please try again later.</p>
</template>

<style scoped>
.help-link {
  justify-self: start;
  background: none;
  border: 0;
  padding: 0;
  font: inherit;
  color: inherit;
  text-decoration: underline;
  cursor: pointer;
}
form {
  display: grid;
  gap: 12px;
}
p { margin: 0; }
</style>
