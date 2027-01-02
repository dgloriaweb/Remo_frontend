<script setup>
import { interface_language, translate } from '../lib/translations.js'

defineProps({
  user: { type: Object, required: true },
  events: { type: Object, required: true },
})
const emit = defineEmits(['page', 'show-json', 'close'])
</script>

<template>
  <section id="user-events">
    <div class="heading">
      <h2 id="events-heading" aria-live="polite">User events · {{ user.name || user.email }} (#{{ user.id }})</h2>
      <button type="button" class="panel-close" :aria-label="translate('close', 'Close', interface_language)"
        @click="emit('close')">×</button>
    </div>
    <div :key="user.id" class="table-scroll" tabindex="0" role="region" aria-labelledby="events-heading">
      <table aria-labelledby="events-heading">
        <thead>
          <tr><th>Event ID</th><th>Date</th><th>Event</th><th>Details</th><th>Origin</th></tr>
        </thead>
        <tbody>
          <tr v-for="event in events.rows" :key="event.id">
            <td>{{ event.id }}</td>
            <td>{{ event.date }}</td>
            <td>
              <code v-if="event.event === 'ASSISTANCE_REQUESTED'"><mark>{{ event.event }}</mark></code>
              <code v-else>{{ event.event }}</code>
            </td>
            <td class="details">
              <button v-if="event.json" type="button" class="name" aria-haspopup="dialog"
                @click="emit('show-json', `${event.event} #${event.id}`, event.json)">
                {{ translate('users_view_json', 'View JSON', interface_language) }}
              </button>
              <template v-else>{{ event.details ?? '—' }}</template>
            </td>
            <td class="origin">{{ event.origin ?? '—' }}</td>
          </tr>
          <tr v-if="!events.rows.length">
            <td colspan="5" role="status">
              <span v-if="events.loading">Loading events…</span>
              <template v-else-if="events.error">
                {{ events.error }}
                <button class="name" @click="emit('page', events.page)">Retry</button>
              </template>
              <span v-else>No events found.</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <nav v-if="events.last > 1" aria-label="Events pages">
      <button v-if="events.page > 1" class="name" @click="emit('page', events.page - 1)">Previous</button>
      Page {{ events.page }} of {{ events.last }}
      <button v-if="events.page < events.last" class="name" @click="emit('page', events.page + 1)">Next</button>
    </nav>
  </section>
</template>
