import { defineStore } from 'pinia'
import { api_http } from '../lib/http.js'

const session_application_id_key = 'application.context.id'
let application_context_request = null

function read_session_application_id() {
  const stored_application_id = Number(sessionStorage.getItem(session_application_id_key))
  return Number.isSafeInteger(stored_application_id) && stored_application_id > 0
    ? stored_application_id
    : null
}

export const useApplicationStore = defineStore('application', {
  state: () => ({
    application_id: read_session_application_id(),
    application_context_error: '',
  }),
  actions: {
    async loadApplicationContext() {
      if (!application_context_request) {
        application_context_request = api_http.get(import.meta.env.VITE_APPLICATION_CONTEXT_PATH)
          .then((response) => {
            const application_id = Number(response.data?.application_id ?? response.data?.data?.application_id)
            if (!Number.isSafeInteger(application_id) || application_id < 1) {
              throw new Error('Unexpected application context response')
            }
            this.application_id = application_id
            sessionStorage.setItem(session_application_id_key, String(application_id))
            this.application_context_error = ''
            return application_id
          })
          .catch((error) => {
            this.application_context_error = error.response?.data?.message ?? 'Could not load application context.'
            throw error
          })
      }
      return application_context_request
    },
  },
})
