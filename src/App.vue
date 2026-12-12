<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import { api_error_state } from './lib/errorHandler.js'
import LanguageSelector from './components/LanguageSelector.vue'

const auth_store = useAuthStore()
const router = useRouter()
const user_menu_open = ref(false)
const mobile_query = window.matchMedia('(max-width: 700px)')
const is_mobile_view = ref(mobile_query.matches)
const menu_hidden = ref(mobile_query.matches)
const is_logged_in = computed(() => Boolean(auth_store.user && auth_store.token))

function on_viewport_change(event) {
  is_mobile_view.value = event.matches
  menu_hidden.value = event.matches
}

function close_mobile_menu() {
  if (is_mobile_view.value) menu_hidden.value = true
}

onMounted(() => mobile_query.addEventListener('change', on_viewport_change))
onUnmounted(() => mobile_query.removeEventListener('change', on_viewport_change))

watch(() => api_error_state.redirect_to_login, async (redirect) => {
  if (redirect) {
    auth_store.user = null
    auth_store.token = null
    sessionStorage.removeItem('application.auth.token')
    sessionStorage.removeItem('application.auth.user')
    api_error_state.redirect_to_login = false
    api_error_state.flash_message = ''
    await router.replace({ name: 'login' })
  }
})

async function on_logout() {
  await auth_store.logout()
  user_menu_open.value = false
  await router.replace('/')
}
</script>

<template>
  <div class="app-shell">
    <div v-if="api_error_state.flash_message" class="auth-flash" role="status" aria-live="polite">
      {{ api_error_state.flash_message }}
    </div>
    <header class="app-brand">
      <h1>
        <RouterLink class="brand-link" to="/">
          <img class="brand-logo" src="/drum-guitar-logo.png" alt="" aria-hidden="true" />
          <span>Zenélek Pulzus</span>
        </RouterLink>
      </h1>
      <div v-if="is_mobile_view" class="mobile-menu-controls">
        <LanguageSelector />
        <button
          class="topbar-icon-link"
          type="button"
          :aria-label="menu_hidden ? 'Open menu' : 'Close menu'"
          :aria-expanded="!menu_hidden"
          aria-controls="main-menu"
          @click="menu_hidden = !menu_hidden"
        >
          <svg class="icon-user" viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="menu_hidden" d="M3 6h18M3 12h18M3 18h18" fill="none" stroke="currentColor" stroke-width="2" />
            <path v-else d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" />
          </svg>
        </button>
        <div v-if="is_logged_in" class="user-menu">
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
    </header>
    <div class="app-layout">
      <button
        v-if="is_mobile_view && !menu_hidden"
        class="mobile-menu-backdrop"
        type="button"
        aria-label="Close menu"
        @click="menu_hidden = true"
      ></button>
      <aside class="side-menu" :class="{ 'side-menu-hidden': menu_hidden }" aria-label="Fő navigáció">
        <div class="side-menu-toolbar">
          <div v-if="is_logged_in && !is_mobile_view" class="user-menu">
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
          <LanguageSelector v-if="!is_mobile_view" />
          <button v-if="!is_mobile_view"
            class="topbar-icon-link"
            type="button"
            :aria-label="menu_hidden ? 'Show menu' : 'Hide menu'"
            :aria-expanded="!menu_hidden"
            aria-controls="main-menu"
            @click="menu_hidden = !menu_hidden"
          >
            <svg class="icon-user" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h18M3 12h18M3 18h18" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </button>
        </div>
        <div
          id="main-menu"
          class="side-menu-content"
          :aria-hidden="menu_hidden"
          :inert="menu_hidden"
        >
          <nav class="side-menu-nav">
            <RouterLink class="side-menu-link" to="/" @click="close_mobile_menu">Home</RouterLink>
            <RouterLink v-if="!is_logged_in" class="side-menu-link" to="/login" @click="close_mobile_menu">Login</RouterLink>
            <RouterLink v-if="!is_logged_in" class="side-menu-link" to="/register" @click="close_mobile_menu">Register</RouterLink>
            <RouterLink class="side-menu-link" to="/users" @click="close_mobile_menu">Users</RouterLink>
          </nav>
          <RouterLink class="side-menu-link contribute-link" to="/contribute" @click="close_mobile_menu">Contribute</RouterLink>
        </div>

      </aside>

      <div class="app-content">
        <RouterView />
      </div>
    </div>
  </div>
</template>
