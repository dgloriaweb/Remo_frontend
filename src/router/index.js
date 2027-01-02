import { createRouter, createWebHistory } from 'vue-router'

import DashboardView from '../views/DashboardView.vue'
import HomeView from '../views/HomeView.vue'
import PasswordResetView from '../views/PasswordResetView.vue'
import LoginView from '../views/LoginView.vue'
import EditUsernameView from '../views/EditUsernameView.vue'
import MyContentView from '../views/MyContentView.vue'
import RegisterView from '../views/RegisterView.vue'
import AddEntryView from '../views/AddEntryView.vue'
import ManageUsersView from '../views/ManageUsersView.vue'
import ManageCategoriesView from '../views/ManageCategoriesView.vue'
import ContributeView from '../views/ContributeView.vue'
import { useAuthStore } from '../stores/auth.js'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: DashboardView },
    { path: '/feature-requests', name: 'feature-requests', component: HomeView },
    { path: '/my-content', name: 'my-content', component: MyContentView, meta: { requires_auth: true } },
    { path: import.meta.env.VITE_PASSWORD_RESET_PAGE, name: 'forgot_password', component: PasswordResetView },
    { path: import.meta.env.VITE_PASSWORD_RESET_PAGE + '/:token', name: 'reset_password', component: PasswordResetView },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/edit_username', name: 'edit_username', component: EditUsernameView, meta: { requires_auth: true } },
    { path: '/register', name: 'register', component: RegisterView },
    { path: '/add_entry', name: 'add_entry', component: AddEntryView, meta: { requires_auth: true } },
    { path: '/manage_users', name: 'manage_users', component: ManageUsersView, meta: { requires_auth: true, requires_admin: true } },
    { path: '/admin/categories', name: 'admin_categories', component: ManageCategoriesView, meta: { requires_auth: true, requires_admin: true } },
    { path: '/admin/help', name: 'admin_help', component: ManageUsersView, props: { help: true }, meta: { requires_auth: true, requires_admin: true } },
    { path: '/contribute', name: 'contribute', component: ContributeView },
  ],
})

router.beforeEach(async (to) => {
  const auth_store = useAuthStore()
  if ((to.name === 'login' || to.name === 'register') && auth_store.user && auth_store.token) {
    return { name: 'home' }
  }
  if (to.meta.requires_auth && !(auth_store.user && auth_store.token)) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.requires_admin && !(await auth_store.checkAdminAccess())) {
    return { name: auth_store.token ? 'home' : 'login' }
  }
})

