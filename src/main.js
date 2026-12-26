import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import { router } from './router/index.js'
import { useApplicationStore } from './stores/application.js'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)

const application_store = useApplicationStore(pinia)
try {
  await application_store.loadApplicationContext()
} catch {
  // Keep the app usable enough to show request errors; category loading also waits for this context.
}

app.use(router).mount('#app')

