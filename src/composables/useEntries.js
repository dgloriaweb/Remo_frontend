import { onMounted, ref } from 'vue'
import { api_http } from '../lib/http.js'
import { useApplicationStore } from '../stores/application.js'

export function useEntries() {
  const entries = ref([])
  const entries_error = ref('')
  const entries_loading = ref(true)
  const application_store = useApplicationStore()

  onMounted(async () => {
    try {
      const application_id = await application_store.loadApplicationContext()
      const response = await api_http.get(import.meta.env.VITE_ENTRIES_PATH, {
        params: { application_id },
      })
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
