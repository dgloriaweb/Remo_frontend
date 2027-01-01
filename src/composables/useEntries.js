import { onMounted, ref } from 'vue'
import { api_http } from '../lib/http.js'
import { useApplicationStore } from '../stores/application.js'

export function useEntries({ ownOnly = false, token } = {}) {
  const entries = ref([])
  const entries_error = ref('')
  const entries_loading = ref(true)
  const application_store = useApplicationStore()

  onMounted(async () => {
    const { application_id } = application_store
    const path = ownOnly ? import.meta.env.VITE_MY_ENTRIES_PATH : import.meta.env.VITE_ENTRIES_PATH
    try {
      if (!path) throw new Error('Missing entries endpoint. Restart Vite to reload the environment.')
      if (ownOnly && !token) throw new Error('Missing access token')
      const response = await api_http.get(path, {
        headers: ownOnly ? { Authorization: `Bearer ${token}` } : {},
        params: { application_id },
      })
      const rows = Array.isArray(response.data) ? response.data : response.data?.data
      if (!Array.isArray(rows)) throw new Error('Unexpected entries response')
      entries.value = rows
    } catch (error) {
      if (import.meta.env.DEV && ownOnly) {
        console.log('[my-content] Request failed', { path, application_id, status: error.response?.status, reason: error.message })
      }
      entries_error.value = error.response?.data?.message ?? 'Could not load entries.'
    } finally {
      entries_loading.value = false
    }
  })

  return { entries, entries_error, entries_loading }
}
