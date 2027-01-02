<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { api_http, pathWithId } from '../lib/http.js'
import { useApplicationStore } from '../stores/application.js'
import { useAuthStore } from '../stores/auth.js'
import { showFlash } from '../lib/flash.js'
import { interface_language, translate } from '../lib/translations.js'

const auth = useAuthStore()
const application = useApplicationStore()
const applicationId = computed(() => Number(application.application_id))
const text = (key, fallback) => translate(key, fallback, interface_language.value)
const categories = ref([])
const loading = ref(false)
const saving = ref(false)
const listError = ref('')
const formError = ref('')
const fieldErrors = ref({})
const editingId = ref(null)
const creating = ref(false)
const codeEdited = ref(false)

const emptyForm = () => ({ code: '', name: '', description: '' })
const form = ref(emptyForm())
const isEditing = computed(() => editingId.value !== null)
const categoryPath = '/admin/categories'

function headers() {
  return { Authorization: `Bearer ${auth.token}`, Accept: 'application/json' }
}

function isCategory(value) {
  return value && Number.isSafeInteger(Number(value.category_id)) && Number(value.category_id) > 0 &&
    typeof value.code === 'string' && typeof value.name === 'string' &&
    (value.description == null || typeof value.description === 'string') &&
    Number(value.application_id) === applicationId.value
}

function suggestCode(name) {
  let code = name.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (code && !/^[a-z]/.test(code)) code = `category_${code}`
  return code.slice(0, 50)
}

watch(() => form.value.name, name => {
  if (creating.value && !codeEdited.value) form.value.code = suggestCode(name)
})

function fieldError(field) {
  const error = fieldErrors.value[field]
  return Array.isArray(error) ? error[0] : error ?? ''
}

function resetForm() {
  creating.value = false
  editingId.value = null
  codeEdited.value = false
  form.value = emptyForm()
  fieldErrors.value = {}
  formError.value = ''
}

function startCreate() {
  resetForm()
  creating.value = true
}

function startEdit(category) {
  resetForm()
  editingId.value = Number(category.category_id)
  form.value = {
    code: category.code,
    name: category.name,
    description: category.description ?? '',
  }
}

async function loadCategories() {
  if (!Number.isSafeInteger(applicationId.value) || applicationId.value < 1) {
    listError.value = text('admin_categories_app_missing', 'The current application could not be identified.')
    return
  }

  loading.value = true
  listError.value = ''
  try {
    const { data } = await api_http.get(import.meta.env.VITE_CATEGORIES_PATH, {
      params: { application_id: applicationId.value },
      headers: headers(),
    })
    if (!Array.isArray(data) || data.some(category => !isCategory(category))) {
      throw new Error('Unexpected categories response')
    }
    categories.value = data
  } catch (error) {
    listError.value = error.response?.status === 403
      ? text('admin_categories_forbidden', 'You are not allowed to manage categories.')
      : error.response?.data?.message || text('admin_categories_load_error', 'Could not load categories.')
  } finally {
    loading.value = false
  }
}

function validateForm() {
  const errors = {}
  const name = form.value.name.trim()
  const description = form.value.description.trim()

  if (!name) errors.name = text('admin_categories_name_required', 'Enter a category name.')
  if (creating.value) {
    if (!/^[a-z][a-z0-9_]{0,49}$/.test(form.value.code)) {
      errors.code = text('admin_categories_code_invalid', 'Use lowercase snake_case for the code.')
    } else if (categories.value.some(category => category.code === form.value.code)) {
      errors.code = text('admin_categories_code_duplicate', 'This code is already used by this application.')
    }
  }

  fieldErrors.value = errors
  return { valid: Object.keys(errors).length === 0, name, description }
}

async function saveCategory() {
  if (saving.value) return
  const values = validateForm()
  if (!values.valid) return
  if (!Number.isSafeInteger(applicationId.value) || applicationId.value < 1) {
    formError.value = text('admin_categories_app_missing', 'The current application could not be identified.')
    return
  }

  saving.value = true
  formError.value = ''
  try {
    const create = creating.value
    const path = create
      ? categoryPath
      : pathWithId(`${categoryPath}/{id}`, editingId.value)
    const payload = create
      ? { code: form.value.code, name: values.name, description: values.description }
      : { name: values.name, description: values.description }
    const { data, status } = await api_http.post(path, payload, {
      params: { application_id: applicationId.value },
      headers: headers(),
    })
    if (status !== (create ? 201 : 200) || !isCategory(data) ||
        (!create && Number(data.category_id) !== editingId.value) ||
        (create && data.code !== form.value.code)) {
      throw new Error('Unexpected category save response')
    }

    showFlash('success', text(
      create ? 'admin_categories_created' : 'admin_categories_updated',
      create ? 'Category created.' : 'Category updated.',
    ))
    resetForm()
    await loadCategories()
  } catch (error) {
    if (error.response?.status === 422) {
      fieldErrors.value = error.response.data?.errors ?? {}
      formError.value = error.response.data?.message ||
        text('admin_categories_validation_error', 'Please check the category details.')
    } else if (error.response?.status === 403) {
      formError.value = text('admin_categories_forbidden', 'You are not allowed to manage categories.')
    } else if (error.response?.status === 404) {
      formError.value = text('admin_categories_not_found', 'The category was not found in this application.')
      await loadCategories()
    } else {
      formError.value = error.response?.data?.message ||
        text('admin_categories_save_error', 'Could not save the category.')
    }
  } finally {
    saving.value = false
  }
}

onMounted(loadCategories)
</script>

<template>
  <main class="page manage-categories">
    <div class="heading">
      <h2>{{ text('admin_categories_title', 'Manage categories') }}</h2>
      <button class="name" type="button" :disabled="loading" @click="loadCategories">
        {{ text('refresh', 'Refresh') }}
      </button>
    </div>

    <button v-if="!creating && !isEditing" class="btn btn-primary" type="button" @click="startCreate">
      {{ text('admin_categories_add', 'Add category') }}
    </button>

    <form v-if="creating || isEditing" class="card" @submit.prevent="saveCategory">
      <h3>{{ text(creating ? 'admin_categories_add' : 'admin_categories_edit', creating ? 'Add category' : 'Edit category') }}</h3>
      <p v-if="formError" class="field-error" role="alert">{{ formError }}</p>
      <p v-if="isEditing" class="form-field">
        <span>{{ text('admin_categories_code', 'Code') }}</span>
        <code>{{ form.code }}</code>
      </p>
      <label v-else class="form-field">
        <span>{{ text('admin_categories_code', 'Code') }}</span>
        <input v-model="form.code" class="form-control form-control-full" maxlength="50"
          pattern="[a-z][a-z0-9_]{0,49}" required @input="codeEdited = true" />
        <span class="hint">{{ text('admin_categories_code_hint', 'Suggested from the name; editable in lowercase snake_case.') }}</span>
        <span v-if="fieldError('code')" class="field-error" role="alert">{{ fieldError('code') }}</span>
      </label>

      <label class="form-field">
        <span>{{ text('admin_categories_name', 'Name') }}</span>
        <input v-model="form.name" class="form-control form-control-full" required />
        <span v-if="fieldError('name')" class="field-error" role="alert">{{ fieldError('name') }}</span>
      </label>

      <label class="form-field">
        <span>{{ text('admin_categories_description', 'Description') }}</span>
        <textarea v-model="form.description" class="form-control form-control-full" rows="3"></textarea>
        <span v-if="fieldError('description')" class="field-error" role="alert">{{ fieldError('description') }}</span>
      </label>

      <div class="actions">
        <button class="btn btn-primary" type="submit" :disabled="saving">
          {{ saving ? text('admin_categories_saving', 'Saving…') : text('save', 'Save') }}
        </button>
        <button class="btn btn-secondary" type="button" :disabled="saving" @click="resetForm">
          {{ text('cancel', 'Cancel') }}
        </button>
      </div>
    </form>

    <p v-if="listError" class="field-error" role="alert">{{ listError }}</p>
    <div class="table-scroll" tabindex="0" role="region" :aria-label="text('admin_categories_title', 'Manage categories')">
      <table>
        <thead>
          <tr>
            <th>{{ text('admin_categories_code', 'Code') }}</th>
            <th>{{ text('admin_categories_name', 'Name') }}</th>
            <th>{{ text('admin_categories_description', 'Description') }}</th>
            <th>{{ text('actions', 'Actions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="category in categories" :key="category.category_id">
            <td><code>{{ category.code }}</code></td>
            <td>{{ category.name }}</td>
            <td>{{ category.description || '—' }}</td>
            <td>
              <button class="name" type="button" :disabled="saving" @click="startEdit(category)">
                {{ text('edit', 'Edit') }}
              </button>
            </td>
          </tr>
          <tr v-if="!categories.length">
            <td colspan="4" role="status">
              <span v-if="loading">{{ text('loading', 'Loading…') }}</span>
              <span v-else>{{ text('admin_categories_empty', 'No categories for this application.') }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </main>
</template>
