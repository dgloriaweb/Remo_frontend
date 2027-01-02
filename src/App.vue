<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import { api_error_state } from './lib/errorHandler.js'
import { interface_language, translate } from './lib/translations.js'
import { showFlash } from './lib/flash.js'
import FlashMessage from './components/FlashMessage.vue'
import LanguageSelector from './components/LanguageSelector.vue'

const auth_store = useAuthStore()
const router = useRouter()
const mobile_query = window.matchMedia('(max-width: 700px)')
const is_mobile_view = ref(mobile_query.matches)
const menu_hidden = ref(mobile_query.matches)
const is_logged_in = computed(() => Boolean(auth_store.user && auth_store.token))

watch(() => auth_store.token, () => {
  auth_store.can_manage_users = false
  if (is_logged_in.value) auth_store.checkAdminAccess()
}, { immediate: true, flush: 'sync' })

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
    if (auth_store.user || auth_store.token) auth_store.clearSession()
    api_error_state.redirect_to_login = false
    await router.replace({ name: 'login' })
  }
}, { immediate: true })

async function on_logout() {
  close_mobile_menu()
  await auth_store.logout()
  await router.replace('/')
  showFlash('success', translate('logout_success', 'You’ve signed out of this browser.', interface_language.value))
}
</script>

<template>
  <div class="app-shell">
    <FlashMessage />
    <header class="app-brand">
      <h1>
        <RouterLink class="brand-link" to="/">
          <img class="brand-logo" src="/drum-guitar-logo.png" alt="" aria-hidden="true" />
          <span>Zenélek Pulzus</span>
        </RouterLink>
      </h1>
      <div v-if="is_mobile_view" class="mobile-menu-controls">
        <LanguageSelector v-if="!menu_hidden" />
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
          <LanguageSelector v-if="!is_mobile_view && !menu_hidden" />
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
            <RouterLink class="side-menu-link" to="/feature-requests" @click="close_mobile_menu">Feature requests</RouterLink>
            <RouterLink v-if="is_logged_in" class="side-menu-link" to="/my-content" @click="close_mobile_menu">
              {{ translate('my_content', 'My Content', interface_language) }}
            </RouterLink>
            <details>
              <summary class="side-menu-link">User</summary>
              <div class="side-menu-submenu">
                <RouterLink v-if="!is_logged_in" class="side-menu-link" to="/login" @click="close_mobile_menu">Login</RouterLink>
                <RouterLink v-if="!is_logged_in" class="side-menu-link" to="/register" @click="close_mobile_menu">Register</RouterLink>
                <RouterLink v-if="is_logged_in" class="side-menu-link" to="/edit_username" @click="close_mobile_menu">Edit username</RouterLink>
                <button v-if="is_logged_in" class="side-menu-link side-menu-action" type="button" @click="on_logout">Logout</button>
              </div>
            </details>
            <details v-if="is_logged_in && auth_store.can_manage_users">
              <summary class="side-menu-link">Admin</summary>
              <div class="side-menu-submenu">
                <RouterLink class="side-menu-link" to="/manage_users" @click="close_mobile_menu">Manage users</RouterLink>
                <RouterLink class="side-menu-link" to="/admin/categories" @click="close_mobile_menu">
                  {{ translate('admin_categories_title', 'Manage categories', interface_language) }}
                </RouterLink>
                <RouterLink class="side-menu-link" to="/admin/help" @click="close_mobile_menu">
                  {{ translate('admin_help', 'HELP', interface_language) }}
                </RouterLink>
              </div>
            </details>
          </nav>
          <RouterLink class="side-menu-link contribute-link" to="/contribute" @click="close_mobile_menu">Contribute</RouterLink>
        </div>

      </aside>

      <div class="app-content">
        <RouterView :key="$route.name" />
      </div>
    </div>
  </div>
</template>
