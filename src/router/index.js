import { createRouter, createWebHistory } from 'vue-router'

import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import AddEntryView from '../views/AddEntryView.vue'
import { useAuthStore } from '../stores/auth.js'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/register', name: 'register', component: RegisterView },
    { path: '/add_entry', name: 'add_entry', component: AddEntryView, meta: { requires_auth: true } },
  ],
})

router.beforeEach((to) => {
  if (to.meta.requires_auth && !useAuthStore().user) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
})

