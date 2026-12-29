import { ref } from 'vue'

export const flash = ref(null)
let timer

export function showFlash(type, message) {
  clearTimeout(timer)
  flash.value = { type, message }
  timer = setTimeout(() => {
    flash.value = null
  }, 1500)
}
