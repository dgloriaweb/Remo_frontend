<script setup>
import { computed, ref } from 'vue'
import events from '../mocks/event.json'
import users from '../mocks/users.json'
import statuses from '../mocks/user_status.json'
import attempts from '../mocks/login_attempts.json'

const accountStatus = new Map(statuses.map(({ user_id, status }) => [user_id, status]))
// Each email can have separate login restrictions for different IP addresses.
const rows = users.flatMap(user => {
  const matches = attempts.filter(attempt => attempt.email === user.email.toLowerCase())
  return (matches.length ? matches : [null]).map(attempt => ({
    user,
    status: accountStatus.get(user.id) ?? 'Unknown',
    attempt,
  }))
})
const selected = ref(rows.find(row => row.attempt?.locked_at)?.user ?? users[0])
const user_events = computed(() =>
  events
    .filter(event => event.user_id === selected.value.id)
    .sort((a, b) => b.date.localeCompare(a.date)),
)
</script>

<template>
  <main class="manage-users">
    <section>
      <h2 id="users-heading">Manage users</h2>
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
              <th>User group</th>
              <th>Application IDs</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="{ user, status, attempt } in rows" :key="user.id + '-' + (attempt?.id ?? 0)" :class="{ selected: selected.id === user.id }">
              <td>
                <button class="name" type="button" :aria-pressed="selected.id === user.id"
                  aria-controls="user-events" @click="selected = user">{{ user.name }}</button>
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
              <td>{{ user.group }}</td>
              <td>{{ user.apps.join(', ') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="user-events">
      <h2 id="events-heading" aria-live="polite">User events · {{ selected.name }} (#{{ selected.id }})</h2>
      <div :key="selected.id" class="table-scroll" tabindex="0" role="region" aria-labelledby="events-heading">
        <table aria-labelledby="events-heading">
          <thead>
            <tr><th>Event ID</th><th>Date</th><th>Event</th><th>Details</th><th>Origin</th></tr>
          </thead>
          <tbody>
            <tr v-for="event in user_events" :key="event.id">
              <td>{{ event.id }}</td>
              <td>{{ event.date }}</td>
              <td><code>{{ event.event }}</code></td>
              <td class="details">{{ event.details }}</td>
              <td>{{ event.origin ?? '—' }}</td>
            </tr>
            <tr v-if="!user_events.length"><td colspan="5">No events recorded.</td></tr>
          </tbody>
        </table>
      </div>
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
