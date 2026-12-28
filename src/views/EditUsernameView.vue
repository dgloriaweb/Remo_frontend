<script setup>
import { onMounted, ref } from 'vue'
import { useAuthStore } from '../stores/auth.js'

const auth_store = useAuthStore()
const username = ref(auth_store.user?.name ?? '')
const loading = ref(true)
const saving = ref(false)
const saved = ref(false)
const error = ref('')

onMounted(async () => {
  try {
    username.value = await auth_store.loadUsername()
  } catch {
    error.value = 'Could not load your username. Please reload the page.'
  } finally {
    loading.value = false
  }
})

async function on_submit() {
  if (loading.value || saving.value || !username.value || username.value === auth_store.user?.name) return
  saving.value = true
  saved.value = false
  error.value = ''
  try {
    username.value = await auth_store.updateUsername(username.value)
    saved.value = true
  } catch (err) {
    error.value = err.response?.data?.errors?.name?.[0] ?? 'Could not save your username. Please try again.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <main class="page">
    <h1>Edit username</h1>
    <form class="card" style="width: 100%; max-width: 520px; box-sizing: border-box; margin-inline: auto"
      @submit.prevent="on_submit">
      <label class="form-field">
        <span>Username</span>
        <input class="form-control form-control-full" v-model.trim="username" type="text" name="name"
          autocomplete="username" maxlength="255" required :disabled="loading || saving"
          @input="saved = false; error = ''" />
      </label>
      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <p v-if="saved" class="text-success" role="status">Username saved.</p>
      <button class="btn btn-primary" type="submit"
        :disabled="loading || saving || !username || username === auth_store.user?.name">
        {{ saving ? 'Saving…' : 'Save' }}
      </button>
    </form>
  </main>
</template>
