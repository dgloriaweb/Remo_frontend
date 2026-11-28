import { onMounted, ref } from 'vue'
import { api_http } from '../lib/http.js'

export function useCategories() {
  const categories = ref([])
  const categories_error = ref('')

  onMounted(async () => {
    try {
      const response = await api_http.get('/categories')
      categories.value = Array.isArray(response.data) ? response.data : response.data.data
      if (!Array.isArray(categories.value)) {
        throw new Error('Unexpected categories response')
      }
    } catch (error) {
      categories_error.value = error.response?.data?.message ?? 'Could not load categories.'
    }
  })

  return { categories, categories_error }
}
