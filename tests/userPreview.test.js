import test from 'node:test'
import assert from 'node:assert/strict'
import { adminRole } from '../src/lib/adminRole.js'
import sample from './fixtures/users.json' with { type: 'json' }
import extra from './fixtures/scenarios.json' with { type: 'json' }
import { fromRow, permissions, simulate } from '../src/preview/userActions.js'

function setup() {
  const users = [...sample.data, ...extra.data].map(fromRow)
  const account = id => users.find(user => user.id === id)
  const allowed = (id, viewer = 1) => permissions(users, account(viewer), account(id))
  const apply = (id, change, viewer = 1) => simulate(users, account(viewer), account(id), change)
  return { account, allowed, apply }
}

test('the API sample supports a blank name and restores guest membership after revocation', () => {
  const { account, allowed, apply } = setup()
  assert.equal(account(1).name, '')
  assert.equal(allowed(1).blocked, null)
  assert.deepEqual(allowed(1).actions, [])
  assert.equal(apply(1, { action: 'disable', reason: 'test' }), undefined)
  assert.equal(allowed(16).blocked, 'config')
  assert.equal(apply(16, { action: 'disable', reason: 'test' }), undefined)
  apply(2, { action: 'promote', member_id: 2 })
  assert.equal(account(2).memberships[0].user_group_id, 2)
  assert.equal(account(2).is_admin, true)
  assert.equal(allowed(2).blocked, 'revokeFirst')
  apply(2, { action: 'revoke', member_id: 2 })
  assert.equal(account(2).is_admin, false)
  assert.deepEqual(account(2).memberships, sample.data[1].user.memberships)
})

test('all administrative memberships must be revoked before disabling', () => {
  const { account, allowed, apply } = setup()
  assert.equal(allowed(17, 13).blocked, 'restricted')
  assert.equal(apply(17, { action: 'revoke', member_id: 108 }, 13), undefined)
  apply(13, { action: 'revoke', member_id: 103 })
  assert.equal(apply(13, { action: 'disable', reason: 'test' }), undefined)
  apply(13, { action: 'revoke', member_id: 104 })
  assert.deepEqual(allowed(13).actions, ['disable'])
  apply(13, { action: 'disable', reason: 'test' })
  apply(13, { action: 'enable' })
  assert.deepEqual(account(13).memberships.map(m => m.group), ['members', 'guests'])
  apply(17, { action: 'revoke', member_id: 108 })
  assert.equal(allowed(1, 13).blocked, 'last')
})

test('disable requires a reason and enable preserves the lockout until unlock', () => {
  const { account, apply } = setup()
  assert.equal(apply(15, { action: 'disable', reason: '  ' }), undefined)
  assert.equal(apply(15, { action: 'disable', reason: ' test ' }, 13).reason, 'test')
  assert.equal(account(15).is_active, false)
  apply(15, { action: 'enable' })
  assert.equal(account(15).locked, true)
  apply(15, { action: 'unlock' })
  assert.equal(account(15).locked, false)
  assert.equal(account(15).is_active, true)
})

test('the initial list includes admin assignments independently of the membership label', () => {
  const { account } = setup()
  for (const { user } of [...sample.data, ...extra.data]) {
    for (const flag of ['is_admin', 'is_superuser', 'is_config_admin']) {
      assert.equal(typeof user[flag], 'boolean')
    }
  }
  assert.equal(adminRole(account(1)), 'superuser')
  assert.equal(adminRole(account(2)), 'none')
  assert.equal(adminRole(account(13)), 'admins')
  assert.equal(adminRole(account(16)), 'configAdmin')
  assert.equal(adminRole({ memberships: [] }), 'unknown')
  assert.equal(adminRole({ memberships: account(13).memberships }), 'admins')
})

test('the original users response works without preview flags and stays unchanged', () => {
  const rows = structuredClone(sample.data)
  for (const { user } of rows) {
    delete user.is_admin
    delete user.is_superuser
    delete user.is_config_admin
  }
  const [viewer, guest] = rows.map(fromRow)
  assert.ok(viewer.is_superuser)
  assert.equal(guest.group, 'guests')
  assert.equal(guest.is_admin, undefined)
  assert.equal(simulate(null, viewer, guest, { action: 'disable', reason: 'test' }).action, 'disable')
  assert.equal(guest.is_active, false)
  assert.equal(rows[1].account_status, 'Enabled')
  assert.deepEqual(rows[1].user.memberships, sample.data[1].user.memberships)
})

test('a partial list cannot identify the last superuser', () => {
  const { account } = setup()
  assert.equal(permissions(null, account(13), account(1)).blocked, 'restricted')
  assert.equal(permissions(null, account(1), { ...account(17), is_last_admin: true }).blocked, 'last')
})
