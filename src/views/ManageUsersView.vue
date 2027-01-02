<script setup>
import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import UserStatusEdit from '../components/UserStatusEdit.vue'
import { useUserStatus } from '../composables/useUserStatus.js'
import { hasAdminRights } from '../lib/adminRole.js'
import UserEvents from '../components/UserEvents.vue'
import UserIcon from '../components/UserIcon.js'
import ConfirmModal from '../components/ConfirmModal.vue'
import { showFlash } from '../lib/flash.js'
import { api_http, pathWithId } from '../lib/http.js'
import { interface_language, translate } from '../lib/translations.js'
import { useApplicationStore } from '../stores/application.js'
import { useAuthStore } from '../stores/auth.js'

const { pending: statusPending, submit: submitStatus } = useUserStatus()
const application = useApplicationStore()
const panel = ref(null)
const props = defineProps({ help: Boolean })
const auth = useAuthStore()
const allowed = computed(() => Boolean(auth.user && auth.token && auth.can_manage_users))
const text = (key, fallback) => translate(key, fallback, interface_language.value)
const adminHeaders = () => ({ Authorization: `Bearer ${auth.token}`, Accept: 'application/json' })
const confirmation = ref(null)
const unlocking = ref(null)
const selected = computed(() => panel.value?.user)
const promoting = ref(null)
const accessStatus = ref(null)

function accessDenied(error) {
  const status = error.response?.status
  if (status !== 401 && status !== 403) return false
  accessStatus.value = status
  auth.can_manage_users = false
  return true
}

async function unlock(user, attempt) {
  if (!allowed.value || !attempt?.locked_at || !attempt.id || unlocking.value !== null) return
  const question = text('users_unlock_confirm', 'Are you sure you want to unlock {name}?')
  const confirmed = await confirmation.value.confirm({
    type: 'warning',
    title: text('users_unlock_title', 'Unlock user'),
    message: question.replace('{name}', () => user.name || user.email),
    label: text('users_unlock', 'Unlock'),
  })
  if (!confirmed || !allowed.value) return

  unlocking.value = attempt.id
  try {
    const { data } = await api_http.post(pathWithId(import.meta.env.VITE_ADMIN_UNLOCK_PATH, attempt.id), undefined, {
      headers: adminHeaders(),
    })
    if (data?.success !== true) throw new Error('Unlock not confirmed')
    showFlash('success', text('users_unlock_success', 'User successfully unlocked.'))
    await loadUsers(users.state.page)
  } catch (error) {
    if (accessDenied(error)) return
    if (error.response?.status === 404) {
      showFlash('warning', text('users_lockout_missing', 'Lockout no longer exists.'))
      await loadUsers(users.state.page)
    } else {
      showFlash('error', text('users_unlock_error', 'Could not unlock the user. Please try again.'))
    }
  } finally {
    unlocking.value = null
  }
}

function adminRole(user) {
  if (user.memberships?.some(m => Number(m.user_group_id) === 1 && m.group === 'superuser')) {
    return 'Superuser'
  }
  return hasAdminRights(user) || user.id === auth.user?.id ? 'Admin' : null
}

async function addAdmin(user) {
  if (promoting.value || !allowed.value || adminRole(user)) return
  const confirmed = await confirmation.value.confirm({
    title: text('users_promote_title', 'Add to admins'),
    message: text('users_promote_confirm', 'Give {user} administrator access?')
      .replace('{user}', () => user.name ? `${user.name} (${user.email})` : user.email),
    details: text('users_promote_details', 'They will be able to manage users and review login activity.'),
    label: text('users_promote_title', 'Add to admins'),
  })
  if (!confirmed || !allowed.value) return

  promoting.value = user.id
  try {
    const { data } = await api_http.post(pathWithId(import.meta.env.VITE_ADMIN_PROMOTE_PATH, user.id), undefined, {
      params: { application_id: application.application_id },
      headers: adminHeaders(),
    })
    const unexpectedGroup = typeof data?.message === 'string' &&
      data.message.startsWith('user group id was unexpected=')
    if (data?.message !== 'User promoted successfully.' && !unexpectedGroup) {
      throw new Error('Promotion not confirmed')
    }
    user.is_admin = true
    showFlash(unexpectedGroup ? 'warning' : 'success',
      unexpectedGroup ? data.message : `${user.email} is now an admin.`)
    if (selected.value?.id === user.id) {
      if (panel.value.type === 'events') loadEvents()
      else closePanel()
    }
  } catch (error) {
    if (accessDenied(error)) return
    showFlash('error', 'Could not confirm admin access. Refresh the list before trying again.')
  } finally {
    promoting.value = null
  }
}

async function getPage(path, page, signal, params = {}) {
  const { data } = await api_http.get(path, {
    params: { page, ...params }, headers: adminHeaders(), signal,
  })
  if (!Array.isArray(data.data)) throw new Error('Invalid list response')
  const pagination = data.meta ?? data
  return { rows: data.data, page: pagination.current_page, last: pagination.last_page }
}

function getApplicationPage(path, page, signal) {
  return getPage(path, page, signal, { application_id: application.application_id })
}

async function getHelpPage(path, page, signal) {
  const lockouts = await getPage(path, page, signal)
  const pending = new Map(lockouts.rows.filter(row => row.assistance_pending)
    .map(row => [row.user_id, row]))
  // User and lockout pages have different sort orders.
  const rows = []
  for (let number = 1; pending.size; number++) {
    const usersPage = await getApplicationPage(import.meta.env.VITE_ADMIN_USERS_PATH, number, signal)
    for (const { user, attempt } of usersPage.rows) {
      const lockout = pending.get(user.id)
      if (!lockout) continue
      pending.delete(user.id)
      if (attempt?.locked_at && attempt.id === lockout.id) {
        rows.push({ user, attempt, json: formatJson(lockout.assistance) })
      }
    }
    if (number >= usersPage.last) break
  }
  return { ...lockouts, rows }
}

function useAdminList(fetchPage = getPage) {
  const state = reactive({ rows: [], page: 1, last: 1, loading: false, error: '' })
  let request
  onScopeDispose(() => request?.abort())
  watch(allowed, permitted => {
    if (!permitted) {
      request?.abort()
      state.rows = []
    }
  }, { flush: 'sync' })

  async function load(path, page = 1) {
    if (!allowed.value) return
    request?.abort()
    request = new AbortController()
    const { signal } = request
    Object.assign(state, { rows: [], page, last: 1, loading: true, error: '' })
    try {
      const result = await fetchPage(path, page, signal)
      if (signal.aborted) return
      Object.assign(state, result)
      return true
    } catch (error) {
      if (signal.aborted || accessDenied(error)) return
      state.error = 'Could not load the data. Please try again.'
    } finally {
      if (!signal.aborted) state.loading = false
    }
  }
  return { state, load, cancel: () => request?.abort() }
}

const users = useAdminList(props.help ? getHelpPage : getApplicationPage)
const events = useAdminList(getApplicationPage)
const detailsDialog = ref(null)
const viewedEvent = ref(null)

function showJson(title, json) {
  viewedEvent.value = { title, json }
  detailsDialog.value.showModal()
}

function formatJson(details) {
  if (typeof details === 'string' && !/^\s*[{\[]/.test(details)) return null
  try {
    const value = typeof details === 'string' ? JSON.parse(details) : details
    return value && typeof value === 'object' ? JSON.stringify(value, null, 2) : null
  } catch {
    return null
  }
}

const eventPage = computed(() => ({
  ...events.state,
  rows: events.state.rows.map(event => ({ ...event, json: formatJson(event.details) })),
}))

async function loadUsers(page = 1) {
  const path = props.help ? import.meta.env.VITE_ADMIN_LOCKOUTS_PATH : import.meta.env.VITE_ADMIN_USERS_PATH
  if (panel.value?.type === 'status' || page !== users.state.page) closePanel()
  if (!await users.load(path, page) || !selected.value) return
  const row = users.state.rows.find(row => row.user.id === selected.value.id)
  if (!row) return closePanel()
  panel.value = { type: 'events', user: row.user }
  await loadEvents(events.state.page)
}

function closePanel() {
  events.cancel()
  panel.value = null
}

function selectUser(user) {
  if (panel.value?.type === 'events' && selected.value.id === user.id) return
  panel.value = { type: 'events', user }
  loadEvents()
}

function editStatus(user) {
  const row = users.state.rows.find(item => item.user.id === user.id)
  if (!row || Number(user.id) === Number(auth.user.id)) return
  events.cancel()
  panel.value = { type: 'status', user, row }
}

function enableUser(user) {
  const row = users.state.rows.find(item => item.user.id === user.id)
  if (!row || Number(user.id) === Number(auth.user.id)) return
  return submitStatus(row, 'enable')
}

function loadEvents(page = 1) {
  return events.load(pathWithId(import.meta.env.VITE_ADMIN_EVENTS_PATH, selected.value.id), page)
}

watch(allowed, permitted => {
  panel.value = viewedEvent.value = null
  if (permitted) {
    accessStatus.value = null
    loadUsers()
  }
}, { immediate: true, flush: 'sync' })
</script>

<template>
  <p v-if="!allowed" role="alert">
    {{ accessStatus === 401 || !auth.user || !auth.token ? text('users_auth_required', 'Authentication required.')
      : text('users_permission_denied', 'Insufficient permissions.') }}
  </p>
  <main v-else class="manage-users">
    <section>
      <div class="heading">
        <h2 id="users-heading">{{ help ? text('admin_help', 'HELP') : 'Manage users' }}</h2>
        <button class="name" :disabled="users.state.loading" @click="loadUsers(users.state.page)">Refresh</button>
      </div>
      <div class="table-scroll" tabindex="0" role="region" aria-labelledby="users-heading">
        <table aria-labelledby="users-heading">
          <thead>
            <tr>
              <th>{{ text('users_name', 'Name') }}</th>
              <template v-if="help">
                <th>{{ text('users_details', 'Details') }}</th>
                <th>{{ text('users_unlock', 'Unlock') }}</th>
              </template>
              <template v-else>
                <th>Email</th>
                <th>Account status</th>
                <th>Failed attempts</th>
                <th>{{ text('users_login_restriction', 'Login restriction') }}</th>
                <th>Actions</th>
                <th>Add to admins</th>
                <th>User group</th>
                <th>Application IDs</th>
              </template>
            </tr>
          </thead>
          <tbody>
            <tr v-for="{ user, account_status, attempt, json } in users.state.rows" :key="user.id"
              :class="{ selected: selected?.id === user.id }">
              <td>
                <template v-if="help">{{ user.name || user.email }}</template>
                <button v-else class="name" type="button"
                  :aria-pressed="panel?.type === 'events' && selected.id === user.id" aria-controls="user-events"
                  @click="selectUser(user)">{{ user.name || user.email }}</button>
              </td>
              <td v-if="help" class="details">
                <button type="button" class="name" aria-haspopup="dialog"
                  @click="showJson(user.name || user.email, json)">
                  {{ text('users_view_json', 'View JSON') }}
                </button>
              </td>
              <template v-else>
                <td>{{ user.email }}</td>
                <td><span class="status" :data-status="account_status">{{ account_status }}</span></td>
                <td>{{ attempt?.failed_attempts ?? 0 }}</td>
              </template>
              <td>
                <template v-if="attempt?.locked_at">
                  <span v-if="!help">
                    <UserIcon name="lock" size="sm" aria-hidden="true" />
                    {{ text('users_locked_since', 'Locked since') }} {{ attempt.locked_at }}
                  </span>
                  <div v-if="attempt.id">
                    <button type="button" class="btn btn-secondary" :disabled="unlocking !== null"
                      @click="unlock(user, attempt)">
                      <UserIcon name="unlock" size="sm" aria-hidden="true" />
                      {{ unlocking === attempt.id ? text('users_unlocking', 'Unlocking…') : text('users_unlock', 'Unlock') }}
                    </button>
                  </div>
                </template>
                <span v-else>—</span>
              </td>
              <template v-if="!help">
                <td>
                  <div v-if="Number(user.id) !== Number(auth.user.id)" class="actions">
                    <!-- Disable Button -->
                    <button v-if="account_status !== 'Disabled'" type="button"
                      :disabled="account_status === 'Disabled' || Number(user.id) === Number(auth.user.id)"
                      :class="{ prominent: account_status === 'Enabled' }" aria-controls="user-status-edit"
                      :aria-expanded="panel?.type === 'status' && selected.id === user.id" @click="editStatus(user)">
                      <UserIcon name="disable" aria-hidden="true" />
                      {{ text('users_disable', 'Disable') }}
                    </button>

                    <!-- Enable Button -->
                    <button v-if="account_status !== 'Enabled'" type="button"
                      :disabled="statusPending || account_status === 'Enabled' || Number(user.id) === Number(auth.user.id)"
                      :class="{ prominent: account_status === 'Disabled' }" @click="enableUser(user)">
                      <UserIcon name="enable" aria-hidden="true" />
                      {{ text('users_enable', 'Enable') }}
                    </button>
                  </div>
                </td>
                <td class="admin-action">
                  <span v-if="adminRole(user)">{{ adminRole(user) }}</span>
                  <button v-else type="button" class="promote-admin" title="Add to admins"
                    :aria-label="`Add ${user.email} to admins`"
                    :disabled="statusPending || promoting !== null || account_status !== 'Enabled' || !!attempt?.locked_at"
                    @click="addAdmin(user)">
                    <UserIcon name="promote" aria-hidden="true" />
                  </button>
                </td>
                <td>{{ user.group }}</td>
                <td>{{ user.apps?.join(', ') }}</td>
              </template>
            </tr>
            <tr v-if="!users.state.rows.length">
              <td :colspan="help ? 3 : 9" role="status">
                <span v-if="users.state.loading">Loading users…</span>
                <template v-else-if="users.state.error">
                  {{ users.state.error }}
                  <button class="name" @click="loadUsers(users.state.page)">Retry</button>
                </template>
                <span v-else-if="help">{{ text('admin_help_empty', 'No pending help requests on this page.') }}</span>
                <span v-else>No users found.</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="users.state.last > 1" aria-label="Users pages">
        <button v-if="users.state.page > 1" class="name" @click="loadUsers(users.state.page - 1)">Previous</button>
        Page {{ users.state.page }} of {{ users.state.last }}
        <button v-if="users.state.page < users.state.last" class="name"
          @click="loadUsers(users.state.page + 1)">Next</button>
      </nav>
    </section>

    <UserEvents v-if="panel?.type === 'events'" :user="selected" :events="eventPage" @page="loadEvents"
      @show-json="showJson" @close="closePanel" />
    <UserStatusEdit v-else-if="panel?.type === 'status'" :key="selected.id" :row="panel.row"
      :pending="statusPending || promoting !== null" @submit="submitStatus(panel.row, $event)" @close="closePanel" />
    <ConfirmModal ref="confirmation" />
    <dialog class="json-dialog" ref="detailsDialog" aria-labelledby="json-heading" @close="viewedEvent = null">
      <h2 id="json-heading">{{ viewedEvent?.title }}</h2>
      <pre>{{ viewedEvent?.json }}</pre>
      <form method="dialog">
        <button class="btn btn-secondary" autofocus>{{ text('close', 'Close') }}</button>
      </form>
    </dialog>
  </main>
</template>
