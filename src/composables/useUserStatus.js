import { ref } from 'vue'
import { api_http, pathWithId } from '../lib/http.js'
import { hasAdminRights } from '../lib/adminRole.js'
import { useAuthStore } from '../stores/auth.js'
import { showFlash } from '../lib/flash.js'
import { label } from '../preview/labels.js'

export function useUserStatus() {
  const auth = useAuthStore()
  const pending = ref(false)

  async function submit(row, action) {
    const { user } = row
    const id = Number(user.id)
    const token = auth.token
    if (pending.value || !token || !auth.can_manage_users || !auth.user ||
        !Number.isSafeInteger(id) || id < 1 || id === Number(auth.user.id)) return
    const revoke = action === 'revoke-admin'
    const enable = action === 'enable'
    if ((!revoke && action !== 'disable' && !enable) ||
        (revoke !== hasAdminRights(user) && !enable) ||
        (enable ? row.account_status !== 'Disabled' : row.account_status === 'Disabled')) return

    pending.value = true
    try {
      const path = pathWithId(import.meta.env.VITE_ADMIN_USERS_PATH + '/{id}/' + action, id)
      const { data, status } = await api_http.post(path, undefined, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      })
      if (auth.token !== token || !auth.can_manage_users) return
      const returned = data?.user ?? data?.data?.user
      if (status < 200 || status >= 300 || data?.success === false || data === false ||
          (typeof data === 'string' && data.trim().startsWith('<')) ||
          (returned?.id != null && Number(returned.id) !== id) ||
          (data?.user_id != null && Number(data.user_id) !== id)) {
        throw new Error('Unconfirmed account change')
      }

      if (enable) {
        if (data?.is_active === false || returned?.is_active === false) throw new Error('Account remains disabled')
        row.account_status = row.status = 'Enabled'
        user.is_active = true
      } else if (revoke) {
        if (data?.is_admin || returned?.is_admin || returned?.is_superuser || returned?.is_config_admin) {
          throw new Error('Admin rights remain')
        }
        user.is_admin = user.is_superuser = user.is_config_admin = false
        // Keep the membership IDs. Only the server can supply replacement roles.
        user.memberships = returned?.memberships ?? user.memberships?.map(m =>
          ['admins', 'superuser'].includes(m.group) ? { ...m, group: null, user_group_id: null } : m)
        user.group = returned?.group ?? user.group?.split(',').map(group => group.trim())
          .filter(group => !['admins', 'superuser'].includes(group)).join(', ')
      } else {
        if (data?.is_active === true || returned?.is_active === true) throw new Error('Account remains active')
        row.account_status = row.status = 'Disabled'
        user.is_active = false
      }
      showFlash('success', label(enable ? 'enabledSuccess' : revoke ? 'revoked' : 'disabledSuccess'))
    } catch (error) {
      if (auth.token !== token || error.response?.status === 401) return
      showFlash('error', error.response?.data?.message ||
        label(enable ? 'enableError' : revoke ? 'revokeError' : 'disableError'))
    } finally {
      pending.value = false
    }
  }

  return { pending, submit }
}
