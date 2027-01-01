import { ref } from 'vue'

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

export function dismissFlash() {
  clearTimeout(timer)
  flash.value = null
}
