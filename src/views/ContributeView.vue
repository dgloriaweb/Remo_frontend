<script setup>
import { computed, ref } from 'vue'
import { validateTranslationFile } from '../lib/translationUpload.js'
import { interface_language, translate } from '../lib/translations.js'

const upload_file = ref(null)
const upload_error = ref('')
const upload_message = ref('')
const validated_translation = ref(null)
const text = (key, fallback) => translate(key, fallback, interface_language.value)

const translation_file_urls = import.meta.glob(
  '../../storage/app/intl/*/translation_*.json',
  { eager: true, query: '?url', import: 'default' },
)

const languages = Object.entries(translation_file_urls)
  .map(([path, url]) => {
    const match = path.match(/\/intl\/([^/]+)\/translation_[^/]+\.json$/)
    return match ? { code: match[1], url, filename: `translation_${match[1]}.json` } : null
  })
  .filter(Boolean)
  .sort((a, b) => a.code.localeCompare(b.code))

const selected_language = ref('')
const selected_translation = computed(() =>
  languages.find((language) => language.code === selected_language.value),
)

function select_upload_file(event) {
  upload_file.value = event.target.files?.[0] ?? null
  upload_error.value = ''
  upload_message.value = ''
  validated_translation.value = null
}

async function upload_translation() {
  upload_error.value = ''
  upload_message.value = ''
  validated_translation.value = null

  const result = await validateTranslationFile(upload_file.value)
  if (result.error) {
    upload_error.value = result.error
    return
  }

  validated_translation.value = result.data
  upload_message.value = 'Translation file is valid. Validation happened in this browser; the file was not sent to a server.'
}
</script>

<template>
    <main class="page">
    <h1>{{ text('contribute_page_heading', 'Contribute') }}</h1>
    <label class="form-field">
      <span>{{ text('localisation', 'Localisation') }}</span>
      <select v-model="selected_language" class="form-control language-select">
        <option value="" disabled>
          {{ text('select_language', 'Select a language') }}</option>
        <option v-for="language in languages" :key="language.code" :value="language.code">
          {{ language.code }}
        </option>
      </select>
    </label>
    <a
      v-if="selected_translation"
      class="btn btn-secondary"
      :href="selected_translation.url"
      :download="selected_translation.filename"
    >
      {{ text('download_translation', 'Download translation') }}
    </a>
    <p v-else-if="languages.length === 0">No translation files available.</p>

    <section class="card" aria-labelledby="upload-heading">
      <h2 id="upload-heading">{{ text('upload_translation', 'Upload a translation') }}</h2>
      <p>{{ text('upload_description', 'Choose a JSON translation file to validate it in your browser.') }}</p>
      <label class="form-field" for="translation-upload">
        <span>Translation JSON (maximum 1 MB)</span>
        <input
          id="translation-upload"
          class="form-control form-control-full"
          type="file"
          accept=".json,application/json"
          @change="select_upload_file"
        />
      </label>
      <button class="btn btn-primary" type="button" @click="upload_translation">
        Validate file
      </button>
      <p v-if="upload_error" role="alert">{{ upload_error }}</p>
      <p v-if="upload_message" role="status">{{ upload_message }}</p>
      <pre v-if="validated_translation" class="translation-preview">{{ JSON.stringify(validated_translation, null, 2) }}</pre>
    </section>
  </main>
</template>

<style scoped>
.language-select {
  width: min(100%, 18rem);
}

.translation-preview {
  max-height: 24rem;
  overflow: auto;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
