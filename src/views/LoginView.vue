<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoginAssistance from '../components/LoginAssistance.vue'
import { useAuthStore } from '../stores/auth.js'

const auth_store = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const login_error = ref(null)
const locked = computed(() => Boolean(login_error.value && auth_store.login_locked))
const requested = ref(false)
const sign_in_disabled = computed(() => auth_store.is_loading || locked.value || requested.value)

function clear_feedback(event) {
  if (locked.value && event.target.name === 'password') return
  login_error.value = null
}

async function on_submit(event) {
  if (sign_in_disabled.value) return
  // Password managers can fill inputs without triggering v-model updates.
  const fields = new FormData(event.currentTarget)
  email.value = fields.get('email')
  password.value = fields.get('password')
  if (!email.value.trim() || !password.value) return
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
      <form @submit.prevent="on_submit" @input="clear_feedback">
        <label class="form-field">
          <span>Email</span>
          <p v-if="login_error && !locked" id="login-error" class="field-error" role="alert">{{ login_error }}</p>
          <input class="form-control form-control-full" v-model="email" type="email" name="email" required autocomplete="email" :aria-describedby="login_error ? 'login-error' : undefined" />
        </label>
        <strong v-if="locked" id="login-error" class="text-error" role="alert">Your account has been locked.</strong>

        <label class="form-field">
          <span>Password</span>
          <input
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

      <LoginAssistance v-model:requested="requested" :email="email" :locked="locked" />
      <p v-if="!login_error && auth_store.user && auth_store.token" class="text-success">Signed in.</p>
      <p><RouterLink to="/register">Create an account</RouterLink></p>
    </div>
  </main>
</template>
