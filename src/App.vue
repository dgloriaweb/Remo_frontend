<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'

const auth_store = useAuthStore()
const router = useRouter()
const user_menu_open = ref(false)
const is_logged_in = computed(() => Boolean(auth_store.user && auth_store.token))

async function on_logout() {
  await auth_store.logout()
  user_menu_open.value = false
  await router.replace('/')
}
</script>

<template>
  <div class="app-shell">
    <aside class="side-menu" aria-label="Fő navigáció">
      <div class="side-menu-footer">
        <template v-if="!is_logged_in">
          <RouterLink class="topbar-link" to="/login">Login</RouterLink>
          <RouterLink class="topbar-link" to="/register">Register</RouterLink>
        </template>

        <div v-else class="user-menu">
          <button class="topbar-icon-link" type="button" aria-label="User menu"
            :aria-expanded="user_menu_open" @click="user_menu_open = !user_menu_open">
            <svg class="icon-user" viewBox="0 0 24 24" role="img" aria-hidden="true">
              <path fill="currentColor" d="M12 12a4 4 0 1 0-4-4a4 4 0 0 0 4 4m0 2c-4.42 0-8 2-8 4.5V21h16v-2.5c0-2.5-3.58-4.5-8-4.5" />
            </svg>
          </button>
          <div v-if="user_menu_open" class="user-menu-popover">
            <button class="user-menu-item" type="button" @click="on_logout">Logout</button>
          </div>
        </div>
      </div>
      <RouterLink class="side-menu-brand" to="/">Zenelek Pulzus</RouterLink>
      <nav class="side-menu-nav">
        <RouterLink class="side-menu-link" to="/">Home</RouterLink>
        <RouterLink v-if="is_logged_in" class="side-menu-link side-menu-action" to="/add_entry">
          Új visszajelzés
        </RouterLink>
        <RouterLink class="side-menu-link" to="/users">Users</RouterLink>
      </nav>

    </aside>

    <div class="app-content">
      <RouterView />
    </div>
  </div>
</template>
