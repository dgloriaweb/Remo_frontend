import { adminRole } from '../lib/adminRole.js'

export function fromRow({ user, account_status, attempt }) {
  const copy = structuredClone(user)
  copy.id = Number(user.id)
  copy.memberships ??= []
  copy.is_active = account_status !== 'Disabled'
  copy.locked = !!attempt?.locked_at || account_status === 'Locked'
  const role = adminRole(user)
  copy.is_superuser = role === 'superuser'
  if (role !== 'unknown') copy.is_admin = role !== 'none'
  return copy
}

// Simulated API permissions for the preview only. A live API must enforce its own rules.
export function permissions(users, viewer, user) {
  const isSuper = viewer.is_superuser
  const canManage = viewer.is_active && viewer.is_admin
  const protectedAccount = user.id === viewer.id || user.is_config_admin || !canManage
  const privileged = user.is_admin === true
  // Only the test fixtures contain a complete list. A paginated response cannot establish this.
  const lastSuper = user.is_superuser && (user.is_last_admin ?? (users && !users.some(other =>
    other.id !== user.id && other.is_active && !other.locked && other.is_superuser)))
  const blocked = user.id === viewer.id ? null : user.is_config_admin ? 'config'
    : lastSuper ? 'last' : privileged ? (isSuper ? 'revokeFirst' : 'restricted') : null
  const actions = []
  if (!protectedAccount) {
    if (!privileged) actions.push(user.is_active ? 'disable' : 'enable')
    if (user.locked && (isSuper || !privileged)) actions.push('unlock')
  }
  const memberships = user.memberships.map(m => {
    let action = null
    if (!protectedAccount && !lastSuper && isSuper) {
      if (['admins', 'superuser'].includes(m.group)) action = 'revoke'
      else if (user.is_active && !user.locked) action = 'promote'
    }
    return { ...m, action }
  })
  return { actions, memberships, blocked }
}

export function simulate(users, viewer, user, { action, member_id, reason }) {
  const allowed = permissions(users, viewer, user)
  const membership = allowed.memberships.find(m => m.member_id === member_id)
  if (action === 'promote' || action === 'revoke') {
    if (membership?.action !== action) return
  } else if (!allowed.actions.includes(action)) return
  if (action === 'disable' && !reason?.trim()) return

  const event = { action, user_id: user.id, actor_id: viewer.id }
  if (action === 'promote' || action === 'revoke') {
    const row = user.memberships.find(m => m.member_id === member_id)
    event.application_id = row.application_id
    event.previous_group = row.group
    if (action === 'promote') {
      row.previous_group = row.group
      row.group = 'admins'
    } else {
      row.group = row.previous_group ?? 'members'
      delete row.previous_group
    }
    row.user_group_id = { admins: 2, members: 3, guests: 4 }[row.group]
    user.group = [...new Set(user.memberships.map(m => m.group))].join(', ')
    user.is_superuser = user.memberships.some(m => m.group === 'superuser')
    user.is_admin = user.is_config_admin || user.is_superuser || user.memberships.some(m => m.group === 'admins')
    event.group = row.group
  } else if (action === 'unlock') {
    user.locked = false
  } else {
    user.is_active = action === 'enable'
    if (!user.is_active) event.reason = reason.trim()
  }
  return event
}
