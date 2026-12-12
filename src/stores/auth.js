import { defineStore } from 'pinia'
import { auth_http } from '../lib/http.js'
import { migrateSessionStorageKey } from '../lib/storage.js'

const login_path = import.meta.env.VITE_AUTH_LOGIN_PATH ?? '/login'
const register_path = import.meta.env.VITE_AUTH_REGISTER_PATH ?? '/register'
const application_id = Number(import.meta.env.VITE_APPLICATION_ID)
const session_token_key = 'application.auth.token'
const session_user_key = 'application.auth.user'

migrateSessionStorageKey(session_token_key, ['feedback.auth.token'])
migrateSessionStorageKey(session_user_key, ['feedback.auth.user'])

function read_session_user() {
  try {
    const stored_user = sessionStorage.getItem(session_user_key)
    return stored_user ? JSON.parse(stored_user) : null
  } catch {
    sessionStorage.removeItem(session_user_key)
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: read_session_user(),
    token: sessionStorage.getItem(session_token_key),
    is_loading: false,
    last_error: null,
  }),
  actions: {
    async login(email, password) {
      this.is_loading = true
      this.last_error = null
      try {
        const response = await auth_http.post(login_path, { email, password })
        const data = response.data

        if (data?.success === false) {
          this.last_error = data?.message ?? 'Login failed'
          return false
        }

        // Some backends only return {success:true}. Keep minimal user info for UI state.
        this.user = data?.user ?? { email }
        this.token = data?.token ?? null
        if (this.token) {
          sessionStorage.setItem(session_token_key, this.token)
          sessionStorage.setItem(session_user_key, JSON.stringify(this.user))
        }
        return true
      } catch (error) {
        const message =
          error?.response?.data?.message ??
          error?.response?.data?.error ??
          error?.message ??
          'Request failed'
        this.last_error = String(message)
        return false
      } finally {
        this.is_loading = false
      }
    },

    async register({ email, password, password_confirmation }) {
      if (!Number.isSafeInteger(application_id) || application_id < 1) {
        this.last_error = 'VITE_APPLICATION_ID must be set to a positive integer.'
        return false
      }

      this.is_loading = true
      this.last_error = null
      try {
        const response = await auth_http.post(
          register_path,
          { email, password, password_confirmation, application_id },
          { headers: { Accept: 'application/json' } },
        )
        const data = response.data

        if (data?.success === false) {
          this.last_error = data?.message ?? 'Register failed'
          return false
        }

        this.user = data?.user ?? { email }
        this.token = data?.token ?? null
        if (this.token) {
          sessionStorage.setItem(session_token_key, this.token)
          sessionStorage.setItem(session_user_key, JSON.stringify(this.user))
        }
        return true
      } catch (error) {
        const message =
          error?.response?.data?.message ??
          error?.response?.data?.error ??
          error?.message ??
          'Request failed'
        this.last_error = String(message)
        return false
      } finally {
        this.is_loading = false
      }
    },

    async logout() {
      try {
        if (this.token) {
          await auth_http.post('/logout', {}, {
            headers: { Authorization: `Bearer ${this.token}` },
          })
        }
      } catch {
        // Clear the local session even if the server cannot revoke the token.
      } finally {
        this.user = null
        this.token = null
        this.last_error = null
        localStorage.clear()
        sessionStorage.clear()

        if ('caches' in window) {
          const cache_names = await caches.keys()
          await Promise.all(cache_names.map((cache_name) => caches.delete(cache_name)))
        }
      }
    },
  },
})

