import { onMounted, ref } from 'vue'
import { api_http } from '../lib/http.js'
import { useApplicationStore } from '../stores/application.js'

export function useCategories() {
  const categories = ref([])
  const categories_error = ref('')
  const application_store = useApplicationStore()

  onMounted(async () => {
    try {
      const application_id = await application_store.loadApplicationContext()
      const response = await api_http.get(import.meta.env.VITE_CATEGORIES_PATH, {
        params: { application_id },
      })
      categories.value = Array.isArray(response.data) ? response.data : response.data.data
      if (!Array.isArray(categories.value)) {
        throw new Error('Unexpected categories response')
      }
    } catch (error) {
      categories_error.value = error.response?.data?.message || application_store.application_context_error || 'Could not load categories.'
    }
  })

  return { categories, categories_error }
}
