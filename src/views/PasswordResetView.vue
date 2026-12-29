<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePasswordReset } from '../composables/usePasswordReset.js'
import { showFlash } from '../lib/flash.js'
import { interface_language, translate } from '../lib/translations.js'

const route = useRoute()
const router = useRouter()
const text = (key, fallback) => translate(key, fallback, interface_language.value)
const token = route.params.token
const email = ref(token ? String(route.query.email ?? '').replaceAll(' ', '+') : '')
const { busy, sent, error, confirmation, submitReset } = usePasswordReset()

async function submit(event) {
  if (busy.value || sent.value) return
  const fields = new FormData(event.currentTarget)
  const payload = { email: fields.get('email').trim().toLowerCase() }
  if (token) {
    payload.token = token
    payload.password = fields.get('password')
    payload.password_confirmation = fields.get('password_confirmation')
    if (payload.password !== payload.password_confirmation) {
      error.value = text('reset_mismatch', 'Passwords must match.')
      return
    }
  }

  if (await submitReset(payload) && token) {
    await router.replace({ name: 'login' })
    showFlash('success', text('reset_done', 'Password reset. Sign in with your new password.'))
  }
}
</script>

<template>
  <main class="page">
    <h1>{{ text('reset_title', 'Reset password') }}</h1>
    <div class="card login-card">
      <p v-if="sent" role="status">{{ confirmation }}</p>
      <form v-else method="post" @submit.prevent="submit">
        <label class="form-field">
          <span>{{ text('reset_email', 'Account email') }}</span>
          <input class="form-control form-control-full" name="email" type="email" autocomplete="username"
            v-model="email" maxlength="255" required :readonly="busy" />
        </label>
        <template v-if="token">
          <label class="form-field">
            <span>{{ text('reset_new', 'New password') }}</span>
            <input class="form-control form-control-full" name="password" type="password"
              autocomplete="new-password" required minlength="8" :readonly="busy" />
          </label>
          <label class="form-field">
            <span>{{ text('reset_confirm', 'Confirm new password') }}</span>
            <input class="form-control form-control-full" name="password_confirmation" type="password"
              autocomplete="new-password" required minlength="8" :readonly="busy" />
          </label>
        </template>
        <p v-if="error" class="field-error" role="alert">{{ error }}</p>
        <button class="btn btn-primary" type="submit" :disabled="busy">
          {{ busy ? text('reset_wait', 'Please wait…') : token ? text('reset_title', 'Reset password') : text('reset_send', 'Send reset link') }}
        </button>
      </form>
      <RouterLink v-if="token" :to="{ name: 'forgot_password' }">{{ text('reset_again', 'Request a new link') }}</RouterLink>
      <RouterLink :to="{ name: 'login' }">{{ text('reset_login', 'Back to login') }}</RouterLink>
    </div>
  </main>
</template>
