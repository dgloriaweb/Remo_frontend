<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'

const auth_store = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const login_error = ref(null)

const can_submit = computed(() => email.value.trim().length > 0 && password.value.length > 0)

async function on_submit() {
  if (!can_submit.value || auth_store.is_loading) return
  login_error.value = null
  if (!(await auth_store.login(email.value, password.value))) {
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

    <form
      class="card"
      style="width: 100%; max-width: 520px; box-sizing: border-box; margin-inline: auto"
      @submit.prevent="on_submit"
    >
      <label class="form-field">
        <span>Email</span>
        <p v-if="login_error" id="login-error" class="field-error" role="alert">{{ login_error }}</p>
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

      <p v-if="!login_error && auth_store.user && auth_store.token" class="text-success">Signed in.</p>
      <p><RouterLink to="/register">Create an account</RouterLink></p>
    </form>
  </main>
</template>
