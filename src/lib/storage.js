export const session_token_key = 'application.auth.token'
export const session_user_key = 'application.auth.user'

export function clearStoredSession() {
  try {
    sessionStorage.removeItem(session_token_key)
    sessionStorage.removeItem(session_user_key)
    sessionStorage.removeItem('feedback.auth.token')
    sessionStorage.removeItem('feedback.auth.user')
    sessionStorage.removeItem('application.context.id')
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}

export function migrateSessionStorageKey(key, previous_keys = []) {
  try {
    if (sessionStorage.getItem(key) === null) {
      const previous_key = previous_keys.find((candidate) => sessionStorage.getItem(candidate) !== null)
      if (previous_key) {
        sessionStorage.setItem(key, sessionStorage.getItem(previous_key))
      }
    }

    for (const previous_key of previous_keys) {
      sessionStorage.removeItem(previous_key)
    }
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}
