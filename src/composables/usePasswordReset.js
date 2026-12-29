import { computed, ref } from 'vue'
import axios from 'axios'
import { interface_language, translate } from '../lib/translations.js'

export function usePasswordReset() {
  const busy = ref(false)
  const sent = ref(false)
  const error = ref('')
  const confirmation = computed(() => translate(
    'reset_sent',
    'If an account matches this email, a password reset link will be sent. Check your inbox for the latest link.',
    interface_language.value,
  ))

  async function submitReset(payload) {
    if (busy.value || sent.value) return false
    busy.value = true
    error.value = ''
    try {
      // Laravel's web routes use the session cookie and Axios's same-origin XSRF header.
      await axios.get(import.meta.env.VITE_CSRF_COOKIE_PATH)
      const path = payload.token ? import.meta.env.VITE_RESET_PASSWORD_PATH : import.meta.env.VITE_FORGOT_PASSWORD_PATH
      const { data } = await axios.post(path, payload, { headers: { Accept: 'application/json' } })
      if (!data?.status) throw new Error('Unexpected password reset response')
      sent.value = !payload.token
      return true
    } catch (failure) {
      if (!payload.token && failure.response?.status === 422 && failure.response.data?.errors?.email) {
        sent.value = true
      } else {
        error.value = failure.response?.data?.message ?? translate('reset_failed', 'Unable to reset your password. Please try again.', interface_language.value)
      }
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, sent, error, confirmation, submitReset }
}
