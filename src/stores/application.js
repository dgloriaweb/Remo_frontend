import { defineStore } from 'pinia'

export const useApplicationStore = defineStore('application', {
  state: () => ({
    application_id: null,
  }),
})
