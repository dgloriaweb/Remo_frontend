import assert from 'node:assert/strict'
import test from 'node:test'
import { createPinia, setActivePinia } from 'pinia'
import { createServer } from 'vite'
import { effectScope, ref } from 'vue'

test('My Content actions', async (t) => {
  const server = await createServer({
    configFile: false,
    envDir: false,
    define: {
      'import.meta.env.VITE_ENTRY_PATH': '"/entries/{id}"',
      'import.meta.env.VITE_ENTRY_DELETE_PATH': '"/entries/{id}/delete"',
      'import.meta.env.VITE_ENTRY_DELETE_CONFIRMATION_PATH': '"/entries/{id}/delete-confirmation"',
    },
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  globalThis.sessionStorage = { getItem: () => null, removeItem() {} }
  t.after(() => { delete globalThis.sessionStorage })
  t.after(() => server.close())
  const { useEntryActions, canModifyEntry } = await server.ssrLoadModule('/src/composables/useEntryActions.js')
  const { api_http } = await server.ssrLoadModule('/src/lib/http.js')
  const { useAuthStore } = await server.ssrLoadModule('/src/stores/auth.js')
  const { flash, dismissFlash } = await server.ssrLoadModule('/src/lib/flash.js')
  const original = { entry_id: 12, title: 'Example', description: 'a'.repeat(350), status_id: 0, category_id: 5 }
  const proof = 'a'.repeat(64)

  function setup(t, respond) {
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.token = 'test-session'
    const calls = []
    api_http.defaults.adapter = async config => {
      calls.push(config)
      return { status: 200, data: await respond(config) }
    }
    const entries = ref([{ ...original }])
    const scope = effectScope()
    const actions = scope.run(() => useEntryActions(entries))
    t.after(() => { scope.stop(); dismissFlash() })
    return { actions, auth, calls, row: entries.value[0] }
  }

  await t.test('PUT sends only the full description and preserves all other fields', async t => {
    const description = 'b'.repeat(400)
    const { actions, row, calls } = setup(t, () => ({ data: { entry_id: 12, description, status_id: 6 } }))
    actions.open(12, 'edit')
    assert.equal(actions.draft.value, original.description)
    assert.equal(actions.canSave.value, false)
    actions.draft.value = description
    await Promise.all([actions.saveDescription(), actions.saveDescription()])
    assert.equal(calls.length, 1)
    assert.equal(calls[0].method, 'put')
    assert.equal(calls[0].url, '/entries/12')
    assert.equal(calls[0].headers.Authorization, 'Bearer test-session')
    assert.deepEqual(JSON.parse(calls[0].data), { description })
    assert.deepEqual(row, { ...original, description })
    assert.equal(flash.value.type, 'success')
  })

  await t.test('failed edit preserves the draft and original record', async t => {
    const { actions, row } = setup(t, () => Promise.reject({ response: { status: 422 } }))
    actions.open(12, 'edit')
    actions.draft.value = 'Retry me'
    await actions.saveDescription()
    assert.equal(actions.draft.value, 'Retry me')
    assert.ok(actions.error.value)
    assert.deepEqual(row, original)
  })

  await t.test('only statuses 0 and 1 allow editing and deletion', async t => {
    const { actions, row, calls } = setup(t)
    for (const status_id of [2, 3, 4, 5, 6, '2', '6', null, undefined, false, '']) {
      row.status_id = status_id
      for (const action of ['edit', 'delete']) {
        actions.open(12, action)
        assert.equal(actions.selected.value, null)
      }
    }
    for (const status_id of [0, 1, '0', '1']) {
      row.status_id = status_id
      for (const action of ['edit', 'delete']) {
        actions.open(12, action)
        assert.ok(actions.selected.value)
        actions.close()
      }
    }
    assert.equal(calls.length, 0)
  })

  await t.test('only a single confirmed, bodyless rejection request updates status to rejected', async t => {
    const { actions, row, calls } = setup(t, config => config.url === '/entries/12/delete-confirmation'
      ? { confirmation_token: proof } : { entry_id: 12, status_id: 6 })
    actions.open(12, 'delete')
    await Promise.all([actions.confirmDelete(), actions.confirmDelete()])
    assert.equal(calls.length, 2)
    const [post, del] = calls
    assert.equal(post.method, 'post')
    assert.equal(post.url, '/entries/12/delete-confirmation')
    assert.deepEqual(JSON.parse(post.data), { confirm: true })
    assert.equal(del.method, 'post')
    assert.equal(del.url, '/entries/12/delete')
    assert.equal(del.headers['X-Delete-Confirmation'], proof)
    assert.equal(del.data, undefined)
    for (const call of calls) {
      assert.equal(call.headers.Authorization, 'Bearer test-session')
      assert.equal(call.params, undefined)
    }
    assert.deepEqual(row, { ...original, status_id: 6 })
    assert.equal(canModifyEntry(row), false)
    assert.equal(flash.value.type, 'success')
  })

  await t.test('a session change while confirming prevents rejection', async t => {
    const pending = Promise.withResolvers()
    const { actions, auth, row, calls } = setup(t, () => pending.promise)
    actions.open(12, 'delete')
    const submit = actions.confirmDelete()
    auth.token = 'new-session'
    pending.resolve({ confirmation_token: proof })
    await submit
    assert.equal(calls.length, 1)
    assert.deepEqual(row, original)
    assert.equal(flash.value, null)
  })

  for (const [name, response, count, type] of [
    ['missing proof', () => ({}), 1, 'error'],
    ['invalid proof', () => ({ confirmation_token: 'invalid' }), 1, 'error'],
    ['confirmation refused', () => Promise.reject({ response: { status: 422 } }), 1, 'warning'],
    ['forbidden', () => Promise.reject({ response: { status: 403 } }), 1, 'warning'],
    ['expired proof', () => Promise.reject({ response: { status: 409 } }), 2, 'warning'],
    ['wrong entry', () => ({ entry_id: 13, status_id: 6 }), 2, 'error'],
  ]) {
    await t.test(name, async t => {
      const { actions, calls, row } = setup(t, config =>
        count === 2 && config.url === '/entries/12/delete-confirmation' ? { confirmation_token: proof } : response())
      actions.open(12, 'delete')
      await actions.confirmDelete()
      assert.equal(calls.length, count)
      assert.deepEqual(row, original)
      assert.equal(flash.value.type, type)
    })
  }
})
