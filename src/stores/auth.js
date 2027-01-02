import { defineStore } from 'pinia'
import { auth_http } from '../lib/http.js'
import { api_error_state } from '../lib/errorHandler.js'
import { showGatewayError } from '../lib/flash.js'
import { interface_language, translate } from '../lib/translations.js'
import { useApplicationStore } from './application.js'
import { migrateSessionStorageKey, session_token_key, session_user_key } from '../lib/storage.js'

const login_path = import.meta.env.VITE_AUTH_LOGIN_PATH
const register_path = import.meta.env.VITE_AUTH_REGISTER_PATH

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
    login_locked: false,
    attempts_remaining: null,
    can_manage_users: false,
  }),
  actions: {
    clearSession() {
      this.user = null
      this.token = null
      this.can_manage_users = false
      this.last_error = null
      sessionStorage.removeItem(session_token_key)
      sessionStorage.removeItem(session_user_key)
    },

    async checkAdminAccess() {
      const token = this.token
      if (!token || !this.user) {
        this.can_manage_users = false
        return false
      }
      let allowed = false
      try {
        const { application_id } = useApplicationStore()
        const { data } = await auth_http.get(import.meta.env.VITE_ADMIN_ACCESS_PATH, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
          params: { application_id },
        })
        allowed = data?.success === true && data?.is_admin === true
      } catch (error) {
        if (token !== this.token) return false
        if (error.response?.status === 502) {
          this.clearSession()
          api_error_state.redirect_to_login = true
          showGatewayError(translate(
            'admin_access_unavailable',
            'Access check failed (502). You’ve been signed out. Please try again later.',
            interface_language.value,
          ))
          return false
        }
      }
      if (token !== this.token) return false
      this.can_manage_users = allowed
      return allowed
    },

    async login(email, password) {
      this.login_locked = false
      this.attempts_remaining = null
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
        this.login_locked = error.response?.status === 429 && error.response.data?.code === 'login_locked'
        const data = error.response?.data
        this.attempts_remaining = data?.attempts_remaining ?? null
        const message = data?.message ?? data?.errors?.email?.[0] ?? data?.error ?? error.message ?? 'Login failed'
        this.last_error = String(message)
        return false
      } finally {
        this.is_loading = false
      }
    },

    async register({ name, email, password, password_confirmation }) {

      this.is_loading = true
      this.last_error = null
      try {
        const { application_id } = useApplicationStore()
        const response = await auth_http.post(
          register_path,
          { name, email, password, password_confirmation, application_id },
          { headers: { Accept: 'application/json' } },
        )
        const data = response.data

        if (data?.success === false) {
          this.last_error = data?.message ?? 'Register failed'
          return false
        }

        this.user = data?.user ?? { name, email }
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

    async loadUsername() {
      return this.requestUsername('get')
    },

    async updateUsername(name) {
      return this.requestUsername('patch', { id: this.user.id, name })
    },

    async requestUsername(method, payload) {
      const token = this.token
      const { data } = await auth_http.request({
        method,
        url: import.meta.env.VITE_USERNAME_PATH,
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        data: payload,
      })
      if (!token || token !== this.token || !data?.id || typeof data.name !== 'string' ||
          (this.user?.id != null && data.id !== this.user.id)) {
        throw new Error('Unexpected username response')
      }
      this.user = { ...this.user, id: data.id, name: data.name }
      sessionStorage.setItem(session_user_key, JSON.stringify(this.user))
      return data.name
    },

    async logout() {
      try {
        if (this.token) {
          await auth_http.post(import.meta.env.VITE_AUTH_LOGOUT_PATH, {}, {
            headers: { Authorization: `Bearer ${this.token}` },
          })
        }
      } catch {
        // Clear the local session even if the server cannot revoke the token.
      } finally {
        this.clearSession()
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

