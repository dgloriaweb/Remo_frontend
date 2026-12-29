<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePasswordReset } from '../composables/usePasswordReset.js'
import LoginAssistance from '../components/LoginAssistance.vue'
import { interface_language, translate } from '../lib/translations.js'
import { useAuthStore } from '../stores/auth.js'

const auth_store = useAuthStore()
const route = useRoute()
const router = useRouter()

const emailInput = ref(null)
const passwordInput = ref(null)
const email = ref('')
const { busy, sent, error, confirmation, submitReset } = usePasswordReset()
const password = ref('')
const login_error = ref(null)
const unlock_message = ref('')
const locked = computed(() => Boolean(login_error.value && auth_store.login_locked))
const attempts_message = computed(() => {
  const count = auth_store.attempts_remaining
  if (!Number.isInteger(count) || count < 0) return ''
  if (count === 1) return translate('login_one_attempt', '1 attempt remaining.', interface_language.value)
  return translate('login_attempts', '{count} attempts remaining.', interface_language.value).replace('{count}', count)
})
const sign_in_disabled = computed(() => auth_store.is_loading || busy.value || locked.value)

watch([email, password], ([address], [previous]) => {
  if (address !== previous) {
    unlock_message.value = ''
    sent.value = false
    error.value = ''
  }
  if (!locked.value || address !== previous) login_error.value = null
})

async function onUnlocked(message) {
  auth_store.login_locked = false
  auth_store.attempts_remaining = null
  auth_store.last_error = null
  login_error.value = null
  password.value = ''
  unlock_message.value = message
  await nextTick()
  passwordInput.value?.focus()
}

function forgotPassword() {
  const input = emailInput.value
  if (!input.value.trim()) return router.push({ name: 'forgot_password' })
  if (!input.reportValidity()) return
  email.value = input.value
  return submitReset({ email: email.value.trim().toLowerCase() })
}

async function on_submit(event) {
  if (sign_in_disabled.value) return
  // Password managers can fill inputs without triggering v-model updates.
  const fields = new FormData(event.currentTarget)
  email.value = fields.get('email')
  password.value = fields.get('password')
  if (!email.value.trim() || !password.value) return
  unlock_message.value = ''
  login_error.value = null
  const submitted_email = email.value
  const submitted_password = password.value
  if (!(await auth_store.login(submitted_email, submitted_password))) {
    if (email.value !== submitted_email || password.value !== submitted_password) return
    login_error.value = auth_store.last_error
  } else {
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    await router.replace(redirect)
  }
}
</script>

<template>
  <main class="page">
    <h1>Login</h1>

    <div class="card login-card">
      <form @submit.prevent="on_submit">
        <div class="form-field">
          <label for="login-email">Email</label>
          <input ref="emailInput" id="login-email" :readonly="busy" class="form-control form-control-full" v-model="email" type="email"
            name="email" required autocomplete="username" :aria-describedby="login_error ? 'login-error' : undefined" />
          <p v-if="login_error" id="login-error" class="text-error" role="alert">
            <strong v-if="locked">Your account has been locked.</strong>
            <span v-else>{{ login_error }}</span>
            <strong v-if="attempts_message">{{ attempts_message }}</strong>
          </p>
        </div>

        <label class="form-field">
          <span>Password</span>
          <input
            ref="passwordInput"
            class="form-control form-control-full"
            v-model="password"
            type="password"
            name="password"
            required
            autocomplete="current-password"
            :aria-describedby="login_error ? 'login-error' : undefined"
          />
        </label>

        <button class="btn btn-primary" type="submit" :disabled="sign_in_disabled">
          {{ auth_store.is_loading ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p v-if="unlock_message" class="text-success" role="status">{{ unlock_message }}</p>
      <LoginAssistance v-if="locked" :email="email" @unlocked="onUnlocked" />
      <p v-if="sent" role="status">{{ confirmation }}</p>
      <button v-else type="button" class="forgot-password" :disabled="busy || auth_store.is_loading" @click="forgotPassword">
        {{ busy ? translate('reset_wait', 'Please wait…', interface_language) : translate('forgot_password', 'Forgot your password?', interface_language) }}
      </button>
      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <p v-if="!login_error && auth_store.user && auth_store.token" class="text-success">Signed in.</p>
      <p><RouterLink to="/register">Create an account</RouterLink></p>
    </div>
  </main>
</template>
