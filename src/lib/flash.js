import { ref } from 'vue'
import { interface_language, translate } from './translations.js'

export const flash = ref(null)
let timer

export function showFlash(type, message, duration_ms = 3000) {
  clearTimeout(timer)
  flash.value = { id: Symbol(), type, message, duration_ms }
  timer = setTimeout(dismissFlash, duration_ms)
}

export function showGatewayError(message) {
  showFlash('error', message, 8000)
}

export function showEntryDeleteFlash(outcome) {
  const language = interface_language.value
  if (outcome === 'success') {
    showFlash('success', translate('entry_delete_success', 'Feedback marked as rejected.', language))
  } else if (outcome === 'warning') {
    showFlash('warning', translate('entry_delete_warning', 'This feedback can’t be deleted.', language), 5000)
  } else {
    showFlash('error', translate('entry_delete_fatal',
      'We couldn’t confirm the deletion. Refresh My Content before trying again.', language), 8000)
  }
}

export function dismissFlash() {
  clearTimeout(timer)
  flash.value = null
}
