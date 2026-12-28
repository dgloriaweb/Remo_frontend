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

function clear_feedback() {
  login_error.value = null
}

const can_submit = computed(() => email.value.trim().length > 0 && password.value.length > 0)

async function on_submit() {
  if (!can_submit.value || auth_store.is_loading) return
  clear_feedback()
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
          <input class="form-control form-control-full" v-model="email" type="email" autocomplete="email" :aria-describedby="login_error ? 'login-error' : undefined" />
        </label>

        <label class="form-field">
          <span>Password</span>
          <input
            class="form-control form-control-full"
            v-model="password"
            type="password"
            autocomplete="current-password"
            :aria-describedby="login_error ? 'login-error' : undefined"
          />
        </label>

        <button class="btn btn-primary" type="submit" :disabled="!can_submit || auth_store.is_loading">
          {{ auth_store.is_loading ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <LoginAssistance :email="email" :locked="locked" />
      <p v-if="!login_error && auth_store.user && auth_store.token" class="text-success">Signed in.</p>
      <p><RouterLink to="/register">Create an account</RouterLink></p>
    </div>
  </main>
</template>

<style scoped>
.login-card {
  width: 100%;
  max-width: 520px;
  box-sizing: border-box;
  margin-inline: auto;
}
form {
  display: grid;
  gap: 12px;
}
</style>
