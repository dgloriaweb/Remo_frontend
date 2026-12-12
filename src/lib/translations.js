import { ref, watch } from 'vue'

const translation_files = import.meta.glob('../../storage/app/intl/*/translation_*.json', {
  eager: true,
  import: 'default',
})

const catalogues = Object.fromEntries(
  Object.entries(translation_files).flatMap(([path, catalogue]) => {
    const match = path.match(/\/intl\/([^/]+)\/translation_[^/]+\.json$/)
    return match ? [[match[1], catalogue]] : []
  }),
)

export const available_translation_languages = ['en', ...Object.keys(catalogues)]
  .filter((language, index, languages) => languages.indexOf(language) === index)
  .sort((a, b) => a === 'en' ? -1 : b === 'en' ? 1 : a.localeCompare(b))

function read_saved_language() {
  try {
    const saved_language = localStorage.getItem('interface.language')
    return available_translation_languages.includes(saved_language) ? saved_language : 'en'
  } catch {
    return 'en'
  }
}

export const interface_language = ref(read_saved_language())

watch(interface_language, (language) => {
  try {
    localStorage.setItem('interface.language', language)
  } catch {
    // The language still works for this session when storage is unavailable.
  }
})

/** Resolve a stable frontend key, falling back to English when untranslated. */
export function translate(key, fallback, language = 'en') {
  const entry = catalogues[language]?.frontend?.[key]
  if (typeof entry === 'string') return entry
  if (entry && typeof entry[language] === 'string') return entry[language]
  if (entry && typeof entry.en === 'string') return entry.en
  return fallback
}
