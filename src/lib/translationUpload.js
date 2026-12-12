export const MAX_TRANSLATION_UPLOAD_BYTES = 1024 * 1024

function has_translation_entries(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const entries = Object.entries(value)
  if (entries.length === 0) return false

  const is_locale_map = entries.every(([locale, text]) =>
    /^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(locale) && typeof text === 'string',
  )
  if (is_locale_map) return true

  return entries.every(([, child]) => has_translation_entries(child))
}

/** Validate an uploaded translation file locally and return its parsed data. */
export async function validateTranslationFile(file) {
  if (!file) return { error: 'Choose a translation JSON file.' }
  if (!file.name.toLowerCase().endsWith('.json')) return { error: 'The file must have a .json extension.' }
  if (file.size > MAX_TRANSLATION_UPLOAD_BYTES) return { error: 'The file must be 1 MB or smaller.' }

  let translation
  try {
    translation = JSON.parse(await file.text())
  } catch {
    return { error: 'The file does not contain valid JSON.' }
  }

  if (!translation || typeof translation !== 'object' || Array.isArray(translation)) {
    return { error: 'The JSON root must be an object.' }
  }

  const sections = Object.entries(translation)
  if (sections.length === 0 || !sections.every(([section, entries]) =>
    ['frontend', 'backend', 'database'].includes(section) && has_translation_entries(entries),
  )) {
    return { error: 'Expected non-empty frontend, backend, or database translation sections with locale text values.' }
  }

  return { error: '', data: translation }
}
