// Admin assignments are independent of account status and login lockouts.
export function adminRole(user) {
  const hasGroup = (id, code) => user.memberships?.some(m =>
    Number(m.user_group_id) === id && m.group === code)
  if (user.is_superuser || hasGroup(1, 'superuser')) return 'superuser'
  if (user.is_config_admin) return 'configAdmin'
  if (user.is_admin || hasGroup(2, 'admins')) return 'admins'
  return user.is_admin === false ? 'none' : 'unknown'
}

export function hasAdminRights(user) {
  return ['superuser', 'configAdmin', 'admins'].includes(adminRole(user)) ||
    !!user.group?.split(',').some(group => ['admins', 'superuser'].includes(group.trim()))
}
