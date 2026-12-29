<script setup>
import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { showFlash } from '../lib/flash.js'
import { api_http } from '../lib/http.js'
import { interface_language, translate } from '../lib/translations.js'
import { useAuthStore } from '../stores/auth.js'

const props = defineProps({ help: Boolean })
const auth = useAuthStore()
const allowed = computed(() => Boolean(auth.user && auth.token && auth.can_manage_users))
const text = (key, fallback) => translate(key, fallback, interface_language.value)
const adminHeaders = () => ({ Authorization: `Bearer ${auth.token}`, Accept: 'application/json' })
const unlocking = ref(null)
const selected = ref(null)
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
  if (!window.confirm(question.replace('{name}', () => user.name || user.email))) return

  unlocking.value = attempt.id
  try {
    const { data } = await api_http.post(`/admin/login-lockouts/${attempt.id}/unlock`, undefined, {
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

async function addAdmin(user) {
  if (promoting.value || !allowed.value || user.is_admin || user.id === auth.user?.id) return
  if (!window.confirm(`Add ${user.name || user.email} (${user.email}) to admins? They will be able to manage users and review login activity.`)) return

  promoting.value = user.id
  try {
    const { data } = await api_http.post(`/admin/users/${user.id}/promote`, {}, {
      headers: adminHeaders(),
    })
    if (data?.success !== true) throw new Error('Promotion not confirmed')
    user.is_admin = true
    showFlash('success', `${user.email} is now an admin.`)
    if (selected.value?.id === user.id) loadEvents()
  } catch (error) {
    if (accessDenied(error)) return
    showFlash('error', 'Could not confirm admin access. Refresh the list before trying again.')
  } finally {
    promoting.value = null
  }
}

async function getPage(path, page, signal) {
  const { data } = await api_http.get(path, {
    params: { page }, headers: adminHeaders(), signal,
  })
  if (!Array.isArray(data.data)) throw new Error('Invalid list response')
  const pagination = data.meta ?? data
  return { rows: data.data, page: pagination.current_page, last: pagination.last_page }
}

async function getHelpPage(path, page, signal) {
  const lockouts = await getPage(path, page, signal)
  const pending = new Map(lockouts.rows.filter(row => row.assistance_pending)
    .map(row => [row.user_id, row]))
  // User and lockout pages have different sort orders.
  const rows = []
  for (let number = 1; pending.size; number++) {
    const usersPage = await getPage('/admin/users', number, signal)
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
  return { state, load }
}

const users = useAdminList(props.help ? getHelpPage : getPage)
const events = useAdminList()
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

const eventRows = computed(() => events.state.rows.map(event => ({
  ...event, json: formatJson(event.details),
})))

async function loadUsers(page = 1) {
  const path = props.help ? '/admin/login-lockouts' : '/admin/users'
  if (!await users.load(path, page) || props.help) return
  const rows = users.state.rows
  const previous = rows.find(row => row.user.id === selected.value?.id)
  selected.value = (previous ?? rows.find(row => row.attempt?.locked_at) ?? rows[0])?.user ?? null
  if (selected.value) await loadEvents(previous ? events.state.page : 1)
}

function selectUser(user) {
  if (selected.value?.id === user.id) return
  selected.value = user
  loadEvents()
}

function loadEvents(page = 1) {
  return events.load(`/admin/users/${selected.value.id}/events`, page)
}

watch(allowed, permitted => {
  selected.value = viewedEvent.value = null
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
            <tr v-for="{ user, status, attempt, json } in users.state.rows" :key="user.id" :class="{ selected: selected?.id === user.id }">
              <td>
                <template v-if="help">{{ user.name || user.email }}</template>
                <button v-else class="name" type="button" :aria-pressed="selected?.id === user.id"
                  aria-controls="user-events" @click="selectUser(user)">{{ user.name || user.email }}</button>
              </td>
              <td v-if="help" class="details">
                <button type="button" class="name" aria-haspopup="dialog" @click="showJson(user.name || user.email, json)">
                  {{ text('users_view_json', 'View JSON') }}
                </button>
              </td>
              <template v-else>
                <td>{{ user.email }}</td>
                <td><span class="status" :data-status="status">{{ status }}</span></td>
                <td>{{ attempt?.failed_attempts ?? 0 }}</td>
              </template>
              <td>
                <template v-if="attempt?.locked_at">
                  <span v-if="!help" class="status" data-status="Locked">
                    {{ text('users_locked_since', 'Locked since') }} {{ attempt.locked_at }}
                  </span>
                  <div v-if="attempt.id">
                    <button type="button" class="btn btn-secondary" :disabled="unlocking !== null"
                      @click="unlock(user, attempt)">
                      {{ unlocking === attempt.id ? text('users_unlocking', 'Unlocking…') : text('users_unlock', 'Unlock') }}
                    </button>
                  </div>
                </template>
                <span v-else>—</span>
              </td>
              <template v-if="!help">
                <td>
                  <div class="actions">
                    <button v-if="status === 'Disabled'" type="button" disabled title="Enable" aria-label="Enable">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>
                    </button>
                    <button v-else type="button" disabled title="Disable" aria-label="Disable">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/></svg>
                    </button>
                    <button type="button" disabled title="Edit" aria-label="Edit">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4"/></svg>
                    </button>
                  </div>
                </td>
                <td class="admin-action">
                  <span v-if="user.is_admin || user.id === auth.user?.id">Admin</span>
                  <button v-else type="button" class="cap" title="Add to admins"
                    :aria-label="`Add ${user.email} to admins`"
                    :disabled="promoting !== null || status !== 'Active' || !!attempt?.locked_at"
                    @click="addAdmin(user)">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7"/>
                    </svg>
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
        <button class="name" :disabled="users.state.page <= 1" @click="loadUsers(users.state.page - 1)">Previous</button>
        Page {{ users.state.page }} of {{ users.state.last }}
        <button class="name" :disabled="users.state.page >= users.state.last" @click="loadUsers(users.state.page + 1)">Next</button>
      </nav>
    </section>

    <section v-if="selected" id="user-events">
      <h2 id="events-heading" aria-live="polite">User events · {{ selected.name || selected.email }} (#{{ selected.id }})</h2>
      <div :key="selected.id" class="table-scroll" tabindex="0" role="region" aria-labelledby="events-heading">
        <table aria-labelledby="events-heading">
          <thead>
            <tr><th>Event ID</th><th>Date</th><th>Event</th><th>Details</th><th>Origin</th></tr>
          </thead>
          <tbody>
            <tr v-for="event in eventRows" :key="event.id">
              <td>{{ event.id }}</td>
              <td>{{ event.date }}</td>
              <td>
                <code v-if="event.event === 'ASSISTANCE_REQUESTED'"><mark>{{ event.event }}</mark></code>
                <code v-else>{{ event.event }}</code>
              </td>
              <td class="details">
                <button v-if="event.json" type="button" class="name" aria-haspopup="dialog"
                  @click="showJson(`${event.event} #${event.id}`, event.json)">
                  {{ text('users_view_json', 'View JSON') }}
                </button>
                <template v-else>{{ event.details ?? '—' }}</template>
              </td>
              <td>{{ event.origin ?? '—' }}</td>
            </tr>
            <tr v-if="!events.state.rows.length">
              <td colspan="5" role="status">
                <span v-if="events.state.loading">Loading events…</span>
                <template v-else-if="events.state.error">
                  {{ events.state.error }}
                  <button class="name" @click="loadEvents(events.state.page)">Retry</button>
                </template>
                <span v-else>No events found.</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="events.state.last > 1" aria-label="Events pages">
        <button class="name" :disabled="events.state.page <= 1" @click="loadEvents(events.state.page - 1)">Previous</button>
        Page {{ events.state.page }} of {{ events.state.last }}
        <button class="name" :disabled="events.state.page >= events.state.last" @click="loadEvents(events.state.page + 1)">Next</button>
      </nav>
    </section>
    <dialog ref="detailsDialog" aria-labelledby="json-heading" @close="viewedEvent = null">
      <h2 id="json-heading">{{ viewedEvent?.title }}</h2>
      <pre>{{ viewedEvent?.json }}</pre>
      <form method="dialog">
        <button class="btn btn-secondary" autofocus>{{ text('users_close', 'Close') }}</button>
      </form>
    </dialog>
  </main>
</template>

<style scoped>
dialog {
  width: min(80vw, 720px);
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--bg);
  color: var(--text-h);
}
dialog pre {
  max-height: 60vh;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.manage-users {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  text-align: left;
}
section {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.heading, nav {
  display: flex;
  align-items: center;
  gap: 12px;
}
nav {
  justify-content: center;
  margin-top: 6px;
}
.name:disabled {
  opacity: 0.5;
  cursor: default;
}
h2 {
  margin: 0 0 6px;
}
.table-scroll {
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
}
section:first-child .table-scroll {
  max-height: max(175px, 45dvh);
}
table {
  width: 100%;
  border-spacing: 0;
  white-space: nowrap;
  font-size: 15px;
  line-height: 1.5;
}
th, td {
  padding: 6px 14px;
}
th {
  position: sticky;
  top: 0;
  background: color-mix(in srgb, var(--text) 9%, var(--bg));
  color: var(--text-h);
  font-weight: 600;
}
td {
  border-top: 1px solid var(--border);
}
.selected {
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  box-shadow: inset 3px 0 var(--accent);
}
button:where(:not(.btn)) {
  background: none;
  border: none;
  font: inherit;
  padding: 0;
  color: inherit;
}
.name {
  font-weight: 600;
  color: var(--text-h);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--accent-border);
}
.name:hover {
  text-decoration-color: var(--accent);
}
.status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.status::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
}
.status[data-status="Active"]::before {
  background: #21966b;
}
.status[data-status="Locked"]::before {
  background: #d58720;
}
.actions {
  display: flex;
  gap: 10px;
}
.actions button {
  display: flex;
  opacity: 0.65;
  cursor: not-allowed;
}
.admin-action {
  text-align: center;
}
.cap {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: var(--accent);
  border-radius: 6px;
  cursor: pointer;
}
.cap:hover:enabled {
  background: color-mix(in srgb, var(--accent) 12%, transparent);
}
.cap:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
svg {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linejoin: round;
}
.details {
  white-space: normal;
  min-width: 14em;
  width: 100%;
}
</style>
