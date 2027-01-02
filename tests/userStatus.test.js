import assert from 'node:assert/strict'
import test from 'node:test'
import { createPinia, setActivePinia } from 'pinia'
import { createServer } from 'vite'

test('Enable user action', async t => {
  const server = await createServer({
    configFile: false,
    envDir: false,
    define: {
      'import.meta.env.VITE_ADMIN_USERS_PATH': '"/admin/users"',
    },
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  globalThis.sessionStorage = { getItem: () => null, removeItem() {} }
  t.after(() => { delete globalThis.sessionStorage })
  t.after(() => server.close())
  const { useUserStatus } = await server.ssrLoadModule('/src/composables/useUserStatus.js')
  const { api_http } = await server.ssrLoadModule('/src/lib/http.js')
  const { useApplicationStore } = await server.ssrLoadModule('/src/stores/application.js')
  const { useAuthStore } = await server.ssrLoadModule('/src/stores/auth.js')
  const { dismissFlash, flash } = await server.ssrLoadModule('/src/lib/flash.js')
  t.after(dismissFlash)

  setActivePinia(createPinia())
  useApplicationStore().application_id = 2
  const auth = useAuthStore()
  auth.user = { id: 1 }
  auth.token = 'test-session'
  auth.can_manage_users = true
  const calls = []
  api_http.defaults.adapter = async config => {
    calls.push(config)
    return { status: 200, data: { success: true, is_active: true } }
  }
  const row = {
    user: { id: 2, is_active: false },
    account_status: 'Disabled',
    status: 'Disabled',
  }
  const { submit } = useUserStatus()

  await submit(row, 'enable')

  assert.equal(calls.length, 1)
  assert.equal(calls[0].method, 'post')
  assert.equal(calls[0].url, '/admin/users/2/enable')
  assert.deepEqual(calls[0].params, { application_id: 2 })
  assert.equal(calls[0].headers.Authorization, 'Bearer test-session')
  assert.equal(calls[0].data, undefined)
  assert.equal(row.account_status, 'Enabled')
  assert.equal(row.status, 'Enabled')
  assert.equal(row.user.is_active, true)
  assert.equal(flash.value.type, 'success')

  await submit(row, 'enable')
  assert.equal(calls.length, 1)
})
