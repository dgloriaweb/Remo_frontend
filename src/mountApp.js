import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import { router } from './router/index.js'
import { useApplicationStore } from './stores/application.js'

export function mountApp(application_id) {
  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  useApplicationStore(pinia).application_id = application_id
  sessionStorage.setItem('application.context.id', String(application_id))

  document.querySelector('link[rel="icon"]').href = '/drum-guitar-logo.png'
  app.use(router).mount('#app')
}
