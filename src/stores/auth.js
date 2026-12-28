import { defineStore } from 'pinia'
import { auth_http } from '../lib/http.js'
import { useApplicationStore } from './application.js'
import { migrateSessionStorageKey } from '../lib/storage.js'

const login_path = import.meta.env.VITE_AUTH_LOGIN_PATH ?? '/login'
const register_path = import.meta.env.VITE_AUTH_REGISTER_PATH ?? '/register'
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
    login_locked: false,
    can_manage_users: false,
  }),
  actions: {
    async checkAdminAccess() {
      const token = this.token
      if (!token || !this.user) {
        this.can_manage_users = false
        return false
      }
      let allowed = false
      try {
        // Use the same Laravel gate as the grid without downloading the user list.
        const response = await auth_http.head('/admin/users', {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        })
        allowed = response.status === 200 && response.headers['content-type']?.includes('application/json') === true
      } catch {
        // Keep admin navigation hidden if permission cannot be confirmed.
      }
      if (token !== this.token) return false
      this.can_manage_users = allowed
      return allowed
    },

    async login(email, password) {
      this.login_locked = false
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
        if (error.response?.status === 422) {
          this.last_error = 'The provided credentials are incorrect.'
          return false
        }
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

    async register({ name, email, password, password_confirmation }) {

      this.is_loading = true
      this.last_error = null
      try {
        const application_id = await useApplicationStore().loadApplicationContext()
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
        url: '/user/name',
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

