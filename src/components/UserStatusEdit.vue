<script setup>
import { computed } from 'vue'
import UserIcon from './UserIcon.js'
import { interface_language, translate } from '../lib/translations.js'
import { hasAdminRights } from '../lib/adminRole.js'

const props = defineProps({
  row: { type: Object, required: true },
  pending: Boolean,
})
const emit = defineEmits(['close', 'submit'])
const user = computed(() => props.row.user)
const admin = computed(() => hasAdminRights(user.value))
const disabled = computed(() => props.row.account_status === 'Disabled')
const locked = computed(() => !!props.row.attempt?.locked_at || props.row.account_status === 'Locked')
const appIds = computed(() => user.value.apps ?? user.value.memberships?.map(m => m.application_id) ?? [])
const text = (key, fallback) => translate(key, fallback, interface_language.value)
</script>

<template>
  <section id="user-status-edit" aria-labelledby="status-heading"
    @keydown.esc="emit('close')">
    <div class="editor">
      <header>
        <div class="identity">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20v-1a7 5 0 0 1 14 0v1" stroke-linecap="round" />
          </svg>
          <h2 id="status-heading" aria-live="polite">{{ user.name || user.email }}</h2>
        </div>
        <button type="button" class="panel-close" :aria-label="text('close', 'Close')" @click="emit('close')">×</button>
      </header>
      <div class="content">
        <dl>
          <div>
            <dt>{{ text('users_account', 'Account') }}</dt>
            <dd class="status" :data-status="!disabled ? 'Enabled' : 'Disabled'">
              {{ text(!disabled ? 'users_status_enabled' : 'users_status_disabled', !disabled ? 'Enabled' : 'Disabled') }}
            </dd>
          </div>
          <div>
            <dt>{{ text('users_login', 'Login') }}</dt>
            <dd><UserIcon :name="locked ? 'lock' : 'unlock'" aria-hidden="true" />
              {{ text(locked ? 'users_login_locked' : 'users_login_unlocked', locked ? 'Locked' : 'Unlocked') }}</dd>
          </div>
          <div>
            <dt>{{ text('users_role', 'Role') }}</dt>
            <dd>{{ user.group || '—' }}</dd>
          </div>
          <div>
            <dt>{{ text('users_application_ids', 'Application IDs') }}</dt>
            <dd>{{ appIds.join(', ') || '—' }}</dd>
          </div>
        </dl>
        <div class="submission" :aria-busy="pending">
          <button class="btn btn-secondary" type="button" :disabled="pending || disabled || !admin"
            @click="emit('submit', 'revoke-admin')">{{ text('users_revoke_admin', 'Revoke admin rights') }}</button>
          <button class="btn btn-danger" type="button" :disabled="pending || disabled || admin"
            @click="emit('submit', 'disable')">
            <UserIcon name="disable" aria-hidden="true" />{{ text('users_confirm_disable', 'Confirm disable user') }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
#user-status-edit {
  container-type: inline-size;
  overflow-wrap: anywhere;
  font-size: 15px;
  line-height: 1.45;
}
.editor {
  overflow: auto;
  background: var(--bg);
  color: var(--text-h);
  border: 1px solid var(--border);
  border-radius: 12px;
}
header, .identity, .submission {
  display: flex;
  align-items: center;
  gap: 12px;
}
header {
  padding: 12px 20px;
  border-bottom: 1px solid var(--border);
}
.identity { min-width: 0; margin-right: auto; }
.identity svg {
  flex: none;
  width: 22px;
  height: 22px;
  padding: 7px;
  border-radius: 10px;
  background: var(--wisteria);
  color: var(--ink);
}
h2, dl, dd { margin: 0; }
h2 { font-size: 20px; line-height: 1.25; }
dt { color: var(--text); font-size: 14px; }
#user-status-edit .panel-close { margin: 0; border-radius: 8px; color: var(--text); }
.content {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  align-items: center;
}
dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: center;
  align-self: stretch;
  gap: 20px;
  background: var(--selected-bg);
  border-inline-end: 1px solid var(--border);
}
dl, .submission { padding: 18px 22px; }
dd { font-weight: 600; }
dd { margin-top: 4px; }
dd svg { margin-inline-end: 4px; color: var(--text); }
.submission { flex-wrap: wrap; justify-content: center; }
.btn { flex: none; font-weight: 600; box-shadow: none; }
.btn:disabled { opacity: 1; background: var(--card-bg); border-color: var(--border); color: var(--text); }
@container (max-width: 47rem) {
  .content { grid-template-columns: minmax(0, 1fr); }
  dl {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    border-inline-end: none;
    border-bottom: 1px solid var(--border);
  }
  dl, .submission { padding: 14px 16px; }
}
@container (max-width: 32rem) {
  header { flex-wrap: wrap; padding: 12px 16px; gap: 6px; }
  .identity { flex: 1; }
  dl { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .submission { flex-direction: column; align-items: stretch; }
  .btn { white-space: normal; height: auto; min-height: 44px; }
}
</style>
