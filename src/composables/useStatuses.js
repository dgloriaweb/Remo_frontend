import { onMounted, ref } from 'vue'
import { api_http } from '../lib/http.js'

export function useStatuses() {
  const statuses = ref([])
  const statuses_error = ref('')

  onMounted(async () => {
    try {
      const response = await api_http.get(import.meta.env.VITE_STATUSES_PATH)
      statuses.value = Array.isArray(response.data) ? response.data : response.data.data
      if (!Array.isArray(statuses.value)) {
        throw new Error('Unexpected statuses response')
      }
    } catch (error) {
      statuses_error.value = error.response?.data?.message ?? 'Could not load statuses.'
    }
  })

  return { statuses, statuses_error }
}
