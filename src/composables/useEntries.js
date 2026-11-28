import { onMounted, ref } from 'vue'
import { api_http } from '../lib/http.js'

export function useEntries() {
  const entries = ref([])
  const entries_error = ref('')
  const entries_loading = ref(true)

  onMounted(async () => {
    try {
      const response = await api_http.get('/entries')
      entries.value = Array.isArray(response.data) ? response.data : response.data.data
      if (!Array.isArray(entries.value)) {
        throw new Error('Unexpected entries response')
      }
    } catch (error) {
      entries_error.value = error.response?.data?.message ?? 'Could not load entries.'
    } finally {
      entries_loading.value = false
    }
  })

  return { entries, entries_error, entries_loading }
}
