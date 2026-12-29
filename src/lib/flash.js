import { ref } from 'vue'

export const flash = ref(null)
let timer

export function showFlash(type, message) {
  clearTimeout(timer)
  flash.value = { id: Symbol(), type, message }
  timer = setTimeout(dismissFlash, 3000)
}

export function dismissFlash() {
  clearTimeout(timer)
  flash.value = null
}
