<script setup>
import { onScopeDispose, reactive, ref, watch } from 'vue'
import { api_http } from '../lib/http.js'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()
const selected = ref(null)
const promoting = ref(null)
const notice = ref('')
const promotionError = ref('')

async function addAdmin(user) {
  if (promoting.value || !auth.can_manage_users || user.is_admin || user.id === auth.user?.id) return
  if (!window.confirm(`Add ${user.name || user.email} (${user.email}) to admins? They will be able to manage users and review login activity.`)) return

  promoting.value = user.id
  notice.value = ''
  promotionError.value = ''
  try {
    const { data } = await api_http.post(`/admin/users/${user.id}/promote`, {}, {
      headers: { Authorization: `Bearer ${auth.token}`, Accept: 'application/json' },
    })
    if (data?.success !== true) throw new Error('Promotion not confirmed')
    user.is_admin = true
    notice.value = `${user.email} is now an admin.`
    if (selected.value?.id === user.id) loadEvents()
  } catch (error) {
    promotionError.value = error.response?.status === 403
      ? 'You do not have permission to add admins.'
      : 'Could not confirm admin access. Refresh the list before trying again.'
  } finally {
    promoting.value = null
  }
}

function useAdminList() {
  const state = reactive({ rows: [], page: 1, last: 1, loading: false, error: '' })
  let request
  onScopeDispose(() => request?.abort())

  async function load(path, page = 1) {
    request?.abort()
    request = new AbortController()
    const { signal } = request
    Object.assign(state, { rows: [], page, last: 1, loading: true, error: '' })
    try {
      const { data } = await api_http.get(path, {
        params: { page },
        headers: { Authorization: `Bearer ${auth.token}`, Accept: 'application/json' },
        signal,
      })
      if (signal.aborted) return
      if (!Array.isArray(data.data)) throw new Error('Invalid list response')
      // Laravel resource collections nest pagination under meta, ordinary paginators do not.
      const pagination = data.meta ?? data
      state.page = pagination.current_page
      state.last = pagination.last_page
      state.rows = data.data
    } catch (error) {
      if (signal.aborted) return
      if ([401, 403].includes(error.response?.status)) auth.can_manage_users = false
      state.error = error.response?.status === 403
        ? 'You do not have permission to view this information.'
        : 'Could not load the data. Please try again.'
    } finally {
      if (!signal.aborted) state.loading = false
    }
  }
  return { state, load }
}

const users = useAdminList()
const events = useAdminList()

async function loadUsers(page = 1) {
  const previous = selected.value?.id
  selected.value = null
  await users.load('/admin/users', page)
  const rows = users.state.rows
  selected.value = (rows.find(row => row.user.id === previous)
    ?? rows.find(row => row.attempt?.locked_at) ?? rows[0])?.user ?? null
}

function loadEvents(page = 1) {
  return events.load(`/admin/users/${selected.value.id}/events`, page)
}

watch(selected, user => {
  if (user) loadEvents()
})
loadUsers()
</script>

<template>
  <main class="manage-users">
    <section>
      <div class="heading">
        <h2 id="users-heading">Manage users</h2>
        <button class="name" :disabled="users.state.loading" @click="loadUsers(users.state.page)">Refresh</button>
      </div>
      <p v-if="notice" role="status">{{ notice }}</p>
      <p v-if="promotionError" class="field-error" role="alert">{{ promotionError }}</p>
      <div class="table-scroll" tabindex="0" role="region" aria-labelledby="users-heading">
        <table aria-labelledby="users-heading">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Account status</th>
              <th>Failed attempts</th>
              <th>Login restriction</th>
              <th>Actions</th>
              <th>Add to admins</th>
              <th>User group</th>
              <th>Application IDs</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="{ user, status, attempt } in users.state.rows" :key="user.id" :class="{ selected: selected?.id === user.id }">
              <td>
                <button class="name" type="button" :aria-pressed="selected?.id === user.id"
                  aria-controls="user-events" @click="selected = user">{{ user.name || user.email }}</button>
              </td>
              <td>{{ user.email }}</td>
              <td><span class="status" :data-status="status">{{ status }}</span></td>
              <td>{{ attempt?.failed_attempts ?? 0 }}</td>
              <td>
                <span v-if="attempt?.locked_at" class="status" data-status="Locked">
                  Locked since {{ attempt.locked_at }}
                </span>
                <span v-else>—</span>
              </td>
              <td>
                <div class="actions">
                  <button v-if="attempt?.locked_at" type="button" disabled title="Unlock after investigation" aria-label="Unlock after investigation">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0M12 14v3"/></svg>
                  </button>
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
                  :disabled="!auth.can_manage_users || promoting !== null || status !== 'Active' || !!attempt?.locked_at"
                  @click="addAdmin(user)">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7"/>
                  </svg>
                </button>
              </td>
              <td>{{ user.group }}</td>
              <td>{{ user.apps.join(', ') }}</td>
            </tr>
            <tr v-if="!users.state.rows.length">
              <td colspan="9" role="status">
                <span v-if="users.state.loading">Loading users…</span>
                <template v-else-if="users.state.error">
                  {{ users.state.error }}
                  <button class="name" @click="loadUsers(users.state.page)">Retry</button>
                </template>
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
            <tr v-for="event in events.state.rows" :key="event.id">
              <td>{{ event.id }}</td>
              <td>{{ event.date }}</td>
              <td><code>{{ event.event }}</code></td>
              <td class="details">{{ event.details ?? '—' }}</td>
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
  </main>
</template>

<style scoped>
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
button {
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
