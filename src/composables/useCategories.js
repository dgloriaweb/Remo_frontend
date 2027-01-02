import { onMounted, ref } from 'vue'
import { interface_language, translate } from '../lib/translations.js'
import { api_http } from '../lib/http.js'
import { useApplicationStore } from '../stores/application.js'

export function useCategories() {
  const categories = ref([])
  const categories_error = ref('')
  const application_store = useApplicationStore()

  onMounted(async () => {
    try {
      const { application_id } = application_store
      const response = await api_http.get(import.meta.env.VITE_CATEGORIES_PATH, {
        params: { application_id },
      })
      const rows = Array.isArray(response.data) ? response.data : response.data?.data
      if (!Array.isArray(rows)) {
        throw new Error('Unexpected categories response')
      }
      categories.value = rows
    } catch (error) {
      categories_error.value = error.response?.data?.message ||
        translate('categories_error', 'Could not load categories.', interface_language.value)
    }
  })

  return { categories, categories_error }
}
