<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth.js'

const auth_store = useAuthStore()
const name = ref('')
const email = ref('')
const password = ref('')
const password_confirmation = ref('')
const register_error = ref(null)
const registered = ref(false)

async function on_submit() {
  if (auth_store.is_loading || registered.value) return

  register_error.value = null
  if (password.value !== password_confirmation.value) {
    register_error.value = 'Passwords must match.'
    return
  }

  registered.value = await auth_store.register({
    name: name.value,
    email: email.value.toLowerCase(),
    password: password.value,
    password_confirmation: password_confirmation.value,
  })

  if (registered.value) {
    password.value = ''
    password_confirmation.value = ''
  } else {
    register_error.value = auth_store.last_error
  }
}
</script>

<template>
  <main class="auth-page">
    <h1>Register</h1>

    <form class="card" @submit.prevent="on_submit">
      <p v-if="registered" class="text-success" role="status">Account created. <RouterLink to="/">Go to home</RouterLink></p>
      <template v-else>
        <label class="form-field">
          <span>Name</span>
          <input class="form-input form-control-full" v-model.trim="name" autocomplete="name" maxlength="255" required />
        </label>

        <label class="form-field">
          <span>Email</span>
          <input class="form-input form-control-full" v-model.trim="email" type="email" autocomplete="email" maxlength="255" required />
        </label>

        <label class="form-field">
          <span>Password</span>
          <input class="form-input form-control-full" v-model="password" type="password" autocomplete="new-password" minlength="8" required />
        </label>

        <label class="form-field">
          <span>Confirm password</span>
          <input class="form-input form-control-full" v-model="password_confirmation" type="password" autocomplete="new-password" required />
        </label>

        <button class="btn" type="submit" :disabled="auth_store.is_loading">
          {{ auth_store.is_loading ? 'Creating account…' : 'Create account' }}
        </button>

        <p v-if="register_error" class="text-error" role="alert">{{ register_error }}</p>
        <p>Already have an account? <RouterLink to="/login">Sign in</RouterLink></p>
      </template>
    </form>
  </main>
</template>
