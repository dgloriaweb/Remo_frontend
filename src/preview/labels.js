import { interface_language, translate } from '../lib/translations.js'
import labels from './labels.json'

export function label(key) {
  const language = interface_language.value
  const entry = labels[key]
  return translate('users_' + key, entry?.[language] ?? entry?.en ?? key, language)
}
