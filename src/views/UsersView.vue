<script setup>
import { computed, ref } from 'vue'
import events from '../mocks/event.json'

const users = [
  { id: 1, name: 'Anna Kovács', email: 'anna@example.com', status: 'Active', group: 'Admin', apps: [1, 2] },
  { id: 2, name: 'Márk Nagy', email: 'mark@example.com', status: 'Active', group: 'Member', apps: [2] },
  { id: 3, name: 'Eszter Kiss', email: 'eszter@example.com', status: 'Locked', locked_on: '2026-12-24', group: 'Member', apps: [1] },
  { id: 4, name: 'Dániel Szabó', email: 'daniel@example.com', status: 'Disabled', group: 'Member', apps: [2] },
  { id: 5, name: 'Júlia Tóth', email: 'julia@example.com', status: 'Active', group: 'Member', apps: [1] },
]

const selected = ref(users.find(user => user.id === 1))
const user_events = computed(() => events.filter(event => event.user_id === selected.value.id))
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
              <th>Status</th>
              <th>Locked on</th>
              <th>Actions</th>
              <th>User group</th>
              <th>Application IDs</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user.id" :class="{ selected: selected.id === user.id }">
              <td>
                <button class="name" type="button" :aria-pressed="selected.id === user.id"
                  aria-controls="user-events" @click="selected = user">{{ user.name }}</button>
              </td>
              <td>{{ user.email }}</td>
              <td><span class="status" :data-status="user.status">{{ user.status }}</span></td>
              <td>{{ user.locked_on ?? '—' }}</td>
              <td>
                <div class="actions">
                  <button type="button" disabled title="Enable" aria-label="Enable">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>
                  </button>
                  <button type="button" disabled title="Disable" aria-label="Disable">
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
            <tr><th>Date</th><th>Event</th><th>Details</th></tr>
          </thead>
          <tbody>
            <tr v-for="event in user_events" :key="event.date">
              <td>{{ event.date }}</td>
              <td><code>{{ event.event }}</code></td>
              <td class="details">{{ event.details }}</td>
            </tr>
            <tr v-if="!user_events.length"><td colspan="3">No events recorded.</td></tr>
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
  gap: 24px;
  text-align: left;
}
section {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
section:first-child {
  height: 50dvh;
  min-height: 210px;
}
h2 {
  margin: 0 0 12px;
}
.table-scroll {
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
}
section:first-child .table-scroll {
  flex: 1;
}
table {
  width: 100%;
  border-spacing: 0;
  white-space: nowrap;
  font-size: 15px;
  line-height: 1.5;
}
th, td {
  padding: 10px 14px;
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
