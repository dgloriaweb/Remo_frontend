import { onMounted, ref } from 'vue'
import { api_http } from '../lib/http.js'

export function useUserGroups() {
  const user_groups = ref([])
  const user_groups_error = ref('')

  onMounted(async () => {
    try {
      const response = await api_http.get(import.meta.env.VITE_USER_GROUPS_PATH)
      user_groups.value = Array.isArray(response.data) ? response.data : response.data.data
      if (!Array.isArray(user_groups.value)) {
        throw new Error('Unexpected user groups response')
      }
    } catch (error) {
      user_groups_error.value = error.response?.data?.message ?? 'Could not load user groups.'
    }
  })

  return { user_groups, user_groups_error }
}
