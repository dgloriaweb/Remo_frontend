<script setup>
import { computed, ref, watch } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { useApplicationStore } from '../stores/application.js'
import { api_http } from '../lib/http.js'
import ErrorModal from '../components/ErrorModal.vue'
import { handleHttpError } from '../lib/errorHandler.js'
import { showFlash } from '../lib/flash.js'
import { interface_language, translate } from '../lib/translations.js'
import { migrateSessionStorageKey } from '../lib/storage.js'

import { useCategories } from '../composables/useCategories.js'

const text = (key, fallback) => translate(key, fallback, interface_language.value)
const default_status_id = 0
const { categories, categories_error } = useCategories()
const auth_store = useAuthStore()
const application_store = useApplicationStore()
const is_submitting = ref(false)
const submit_error = ref('')
const submit_error_kind = ref('generic')
const field_errors = ref({})
const error_modal_open = ref(false)
const submit_success = ref(false)

function field_error(name) {
  const value = field_errors.value[name]
  return Array.isArray(value) ? value[0] : value ?? ''
}

const unmapped_validation_errors = computed(() => {
  const visible_fields = new Set(['type', 'title', 'description', 'category_id', 'teacher_name', 'teacher_instrument'])
  return Object.entries(field_errors.value)
    .filter(([name]) => !visible_fields.has(name))
    .flatMap(([, messages]) => Array.isArray(messages) ? messages : [messages])
    .filter(Boolean)
    .join(' ')
})

const submit_error_title = computed(() => {
  if (submit_error_kind.value === 'validation') return text('entry_validation_title', 'Check your entries')
  if (submit_error_kind.value === 'server') return text('entry_server_title', 'Server error')
  return text('entry_error_title', 'Could not save feedback')
})
const submit_error_description = computed(() => {
  if (submit_error_kind.value === 'validation') return text('entry_validation_description', 'Please check the form and try again.')
  if (submit_error_kind.value === 'server') return text('entry_server_description', 'A server error occurred while saving. Please try again later.')
  return text('entry_error_description', 'We couldn’t save your feedback. Check the form and try again.')
})

const empty_form = () => ({
  type: 'suggestion',
  title: '',
  description: '',
  category_id: 1,
  status_id: default_status_id,
  teacher_name: '',
  teacher_instrument: '',
})
const draft_suffix = auth_store.user?.member_id ?? auth_store.user?.id ?? auth_store.user?.email ?? 'user'
const draft_key = `application.add-entry.draft.${draft_suffix}`
migrateSessionStorageKey(draft_key, [
  `feedback.add-entry.draft.${draft_suffix}`,
])

function read_draft() {
  try {
    const saved = sessionStorage.getItem(draft_key)
    return saved ? { ...empty_form(), ...JSON.parse(saved), status_id: default_status_id } : empty_form()
  } catch {
    sessionStorage.removeItem(draft_key)
    return empty_form()
  }
}

const form = ref(read_draft())

watch(form, (value) => {
  sessionStorage.setItem(draft_key, JSON.stringify(value))
}, { deep: true })

const is_teacher_feedback = computed(() => Number(form.value.category_id) === 2)

watch(
  () => form.value.category_id,
  (category_id) => {
    if (Number(category_id) !== 2) {
      form.value.teacher_name = ''
      form.value.teacher_instrument = ''
    }
  },
)

const payload_preview = computed(() => {
  return {
    type: form.value.type,
    title: form.value.title,
    description: form.value.description,
    category_id: Number(form.value.category_id),
    status_id: Number(form.value.status_id),
    teacher_name: form.value.teacher_name ?? '',
    teacher_instrument: form.value.teacher_instrument ?? '',
  }
})

async function on_submit() {
  if (is_submitting.value) return
  is_submitting.value = true
  submit_error.value = ''
  field_errors.value = {}
  submit_success.value = false

  try {
    const { application_id } = application_store
    await api_http.post(import.meta.env.VITE_ENTRIES_PATH, payload_preview.value, {
      params: { application_id },
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${auth_store.token}`,
      },
    })
    submit_success.value = true
    showFlash('success', text('entry_success', 'Feedback submitted.'))
    form.value = empty_form()
    sessionStorage.removeItem(draft_key)
  } catch (error) {
    const handled_error = handleHttpError(error)
    if (handled_error.kind === 'unauthorized') return
    if (handled_error.kind === 'validation' && error.response?.data?.errors) {
      field_errors.value = error.response.data.errors
      return
    }
    submit_error_kind.value = handled_error.kind
    submit_error.value = handled_error.message
    error_modal_open.value = true
  } finally {
    is_submitting.value = false
  }
}
</script>

<template>
  <main class="page">
    <h1>{{ text('new_feedback', 'New feedback') }}</h1>
    <ErrorModal
      v-model:open="error_modal_open"
      :kind="submit_error_kind"
      :title="submit_error_title"
      icon="⚠️"
      :description="submit_error_description"
      :details="submit_error"
    />

    <form class="card" @submit.prevent="on_submit">
      <div class="entry-form-grid">
        <section class="entry-col-left">
          <label class="form-field">
            <span>{{ text('entry_type', 'Type') }}</span>
            <p v-if="field_error('type')" id="entry-type-error" class="field-error" role="alert">{{ field_error('type') }}</p>
            <select class="form-control form-control-full" v-model="form.type" :aria-invalid="Boolean(field_error('type'))" :aria-describedby="field_error('type') ? 'entry-type-error' : undefined">
              <option value="bug">{{ text('entry_type_bug', 'Bug') }}</option>
              <option value="feature_request">{{ text('entry_type_feature_request', 'Feature request') }}</option>
              <option value="suggestion">{{ text('entry_type_suggestion', 'Suggestion') }}</option>
              <option value="appreciation">{{ text('entry_type_appreciation', 'Appreciation') }}</option>
            </select>
          </label>

          <label class="form-field">
            <span>{{ text('entry_recipient', 'Who is this for?') }}</span>
            <p v-if="categories_error" class="field-error" role="alert">{{ categories_error }}</p>
            <p v-if="field_error('category_id')" id="entry-category-error" class="field-error" role="alert">{{ field_error('category_id') }}</p>
            <select class="form-control form-control-full" v-model.number="form.category_id" :aria-invalid="Boolean(field_error('category_id'))" :aria-describedby="field_error('category_id') ? 'entry-category-error' : undefined">
              <option v-for="cat in categories" :key="cat.category_id" :value="cat.category_id">
                {{ text(`entry_category_${cat.code}`, cat.name) }}
              </option>
            </select>
          </label>

          <label class="form-field">
            <span>{{ text('entry_title', 'Title') }}</span>
            <p v-if="field_error('title')" id="entry-title-error" class="field-error" role="alert">{{ field_error('title') }}</p>
            <input class="form-control form-control-full" v-model="form.title" :aria-invalid="Boolean(field_error('title'))" :aria-describedby="field_error('title') ? 'entry-title-error' : undefined" />
          </label>

          <div v-if="is_teacher_feedback" class="entry-grid2">
            <p class="hint entry-teacher-hint">{{ text('entry_teacher_hint', 'You can also fill in these optional teacher details.') }}</p>
            <label class="form-field">
              <span>{{ text('entry_teacher_name', 'Teacher’s name') }}</span>
              <p v-if="field_error('teacher_name')" id="entry-teacher-name-error" class="field-error" role="alert">{{ field_error('teacher_name') }}</p>
              <input
                class="form-control form-control-full"
                v-model="form.teacher_name"
                :aria-invalid="Boolean(field_error('teacher_name'))"
                :aria-describedby="field_error('teacher_name') ? 'entry-teacher-name-error' : undefined"
                :placeholder="text('entry_manual', 'Enter manually')"
              />
            </label>
            <label class="form-field">
              <span>{{ text('entry_instrument', 'Instrument') }}</span>
              <p v-if="field_error('teacher_instrument')" id="entry-teacher-instrument-error" class="field-error" role="alert">{{ field_error('teacher_instrument') }}</p>
              <input
                class="form-control form-control-full"
                v-model="form.teacher_instrument"
                :aria-invalid="Boolean(field_error('teacher_instrument'))"
                :aria-describedby="field_error('teacher_instrument') ? 'entry-teacher-instrument-error' : undefined"
                :placeholder="text('entry_manual', 'Enter manually')"
              />
            </label>
          </div>
          <div v-else class="hint">
            {{ text('entry_teacher_note', 'Teacher details appear when you select Teacher as the recipient.') }}
          </div>

          <p v-if="unmapped_validation_errors" class="field-error" role="alert">{{ unmapped_validation_errors }}</p>
          <button class="btn btn-primary" type="submit" :disabled="is_submitting || !auth_store.token">
            {{ is_submitting ? text('entry_saving', 'Saving…') : text('entry_save', 'Save') }}
          </button>
          <RouterLink v-if="submit_success" class="btn btn-secondary" to="/feature-requests">
            {{ text('entry_back_to_requests', 'Back to requests') }}
          </RouterLink>
        </section>

        <section class="entry-col-right">
          <label class="form-field entry-description-field">
            <span>{{ text('entry_description', 'Description') }}</span>
            <p v-if="field_error('description')" id="entry-description-error" class="field-error" role="alert">{{ field_error('description') }}</p>
            <textarea
              class="form-control form-control-full form-textarea entry-description-textarea"
              v-model="form.description"
              :aria-invalid="Boolean(field_error('description'))"
              :aria-describedby="field_error('description') ? 'entry-description-error' : undefined"
            />
          </label>
        </section>
      </div>
    </form>
  </main>
</template>

