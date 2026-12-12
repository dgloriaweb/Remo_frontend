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
