<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showFlash } from '../lib/flash.js'
import { interface_language, translate } from '../lib/translations.js'
import { useAuthStore } from '../stores/auth.js'

const router = useRouter()
const auth_store = useAuthStore()
const username = ref('')
const email = ref('')
const password = ref('')
const password_confirmation = ref('')
const register_error = ref(null)
const confirmation_error = ref(null)

async function on_submit() {
  if (auth_store.is_loading) return

  register_error.value = null
  confirmation_error.value = null
  if (password.value !== password_confirmation.value) {
    confirmation_error.value = 'Passwords must match.'
    return
  }

  const registered = await auth_store.register({
    name: username.value,
    email: email.value.toLowerCase(),
    password: password.value,
    password_confirmation: password_confirmation.value,
  })

  if (!registered) {
    register_error.value = auth_store.last_error
    return
  }

  password.value = ''
  password_confirmation.value = ''
  const failure = await router.replace({ name: 'home' })
  if (!failure) {
    showFlash('success', translate('register_success', 'Account created.', interface_language.value))
  }
}
</script>

<template>
  <main class="page">
    <h1>Register</h1>

    <form
      class="card"
      style="width: 100%; max-width: 520px; box-sizing: border-box; margin-inline: auto"
      @submit.prevent="on_submit"
    >
      <label class="form-field">
        <span>Username (optional)</span>
        <input class="form-control form-control-full" v-model.trim="username" type="text" id="register-nickname" name="name" autocomplete="nickname" maxlength="255" />
      </label>

      <label class="form-field">
        <span>Email</span>
        <input class="form-control form-control-full" v-model.trim="email" type="email" id="register-email" name="email" autocomplete="username" maxlength="255" required />
      </label>

      <label class="form-field">
        <span>Password</span>
        <input class="form-control form-control-full" v-model="password" type="password" id="register-password" name="password" autocomplete="new-password" minlength="8" required />
      </label>

      <label class="form-field">
        <span>Confirm password</span>
        <p v-if="confirmation_error" id="confirmation-error" class="field-error" role="alert">{{ confirmation_error }}</p>
        <input class="form-control form-control-full" v-model="password_confirmation" type="password" id="register-password-confirmation" name="password_confirmation" autocomplete="new-password" required :aria-invalid="Boolean(confirmation_error)" :aria-describedby="confirmation_error ? 'confirmation-error' : undefined" />
      </label>

      <p v-if="register_error" class="field-error" role="alert">{{ register_error }}</p>
      <button class="btn btn-primary" type="submit" :disabled="auth_store.is_loading">
        {{ auth_store.is_loading ? 'Creating account…' : 'Create account' }}
      </button>

      <p>Already have an account? <RouterLink to="/login">Sign in</RouterLink></p>
    </form>
  </main>
</template>
