import { reactive } from 'vue'
import { showFlash } from './flash.js'
import { interface_language, translate } from './translations.js'

export const api_error_state = reactive({
  redirect_to_login: false,
})

let unauthorized_timer

export function handleHttpError(error) {
  const status = error.response?.status
  const validation_errors = error.response?.data?.errors
  const message = validation_errors
    ? Object.values(validation_errors).flat().join(' ')
    : error.response?.data?.message ?? error.message ?? 'A művelet nem sikerült.'

  if (status === 401 && !unauthorized_timer) {
    showFlash('warning', translate('session_expired', 'Session expired. Redirecting to sign in…', interface_language.value))
    unauthorized_timer = window.setTimeout(() => {
      api_error_state.redirect_to_login = true
      unauthorized_timer = undefined
    }, 2000)
  }

  return {
    status,
    kind: status === 422 ? 'validation' : status === 500 ? 'server' : status === 401 ? 'unauthorized' : 'generic',
    message,
  }
}
