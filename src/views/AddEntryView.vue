<script setup>
import { computed, ref, watch } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { api_http } from '../lib/http.js'

import { useCategories } from '../composables/useCategories.js'
import { useUserGroups } from '../composables/useUserGroups.js'
import { useStatuses } from '../composables/useStatuses.js'

const default_user_group_id = 3 // Members
const default_status_id = 1 // open_for_voting
const { categories, categories_error } = useCategories()
const { statuses, statuses_error } = useStatuses()
const { user_groups, user_groups_error } = useUserGroups()
const auth_store = useAuthStore()
const is_submitting = ref(false)
const submit_error = ref('')
const submit_success = ref(false)

const form = ref({
  type: 'suggestion',
  title: '',
  description: '',
  category_id: 1,
  user_group_id: default_user_group_id,
  status_id: default_status_id,
  teacher_name: '',
  teacher_instrument: '',
})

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
    user_group_id: Number(form.value.user_group_id),
    status_id: Number(form.value.status_id),
    teacher_name: form.value.teacher_name ?? '',
    teacher_instrument: form.value.teacher_instrument ?? '',
  }
})

async function on_submit() {
  if (is_submitting.value) return
  is_submitting.value = true
  submit_error.value = ''
  submit_success.value = false

  try {
    await api_http.post('/entries', payload_preview.value, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${auth_store.token}`,
      },
    })
    submit_success.value = true
    form.value.title = ''
    form.value.description = ''
    form.value.teacher_name = ''
    form.value.teacher_instrument = ''
  } catch (error) {
    const validation_errors = error.response?.data?.errors
    submit_error.value = validation_errors
      ? Object.values(validation_errors).flat().join(' ')
      : error.response?.data?.message ?? error.message ?? 'Could not save feedback.'
  } finally {
    is_submitting.value = false
  }
}
</script>

<template>
  <main class="entry-page">
    <h1>Új visszajelzés</h1>

    <form class="card" @submit.prevent="on_submit">
      <div class="entry-form-grid">
        <section class="entry-col-left">
          <label class="form-field">
            <span>Típus</span>
            <select class="form-select form-control-full" v-model="form.type">
              <option value="bug">bug</option>
              <option value="feature_request">feature_request</option>
              <option value="suggestion">suggestion</option>
              <option value="appreciation">appreciation</option>
            </select>
          </label>

          <label class="form-field">
            <span>Kinek szól?</span>
            <span v-if="categories_error" class="text-error" role="alert">{{ categories_error }}</span>
            <select class="form-select form-control-full" v-model.number="form.category_id">
              <option v-for="cat in categories" :key="cat.category_id" :value="cat.category_id">
                {{ cat.name }}
              </option>
            </select>
          </label>

          <label class="form-field">
            <span>Beküldő csoport</span>
            <span v-if="user_groups_error" class="text-error" role="alert">{{ user_groups_error }}</span>
            <select class="form-select form-control-full" v-model.number="form.user_group_id">
              <option
                v-for="grp in user_groups"
                :key="grp.user_group_id"
                :value="grp.user_group_id"
              >
                {{ grp.label }}
              </option>
            </select>
          </label>

          <label class="form-field">
            <span>Státusz</span>
            <span v-if="statuses_error" class="text-error" role="alert">{{ statuses_error }}</span>
            <select class="form-select form-control-full" v-model.number="form.status_id">
              <option v-for="st in statuses" :key="st.status_id" :value="st.status_id">
                {{ st.label }}
              </option>
            </select>
          </label>

          <label class="form-field">
            <span>Cím</span>
            <input class="form-input form-control-full" v-model="form.title" />
          </label>

          <div v-if="is_teacher_feedback" class="entry-grid2">
            <label class="form-field">
              <span>Tanár neve</span>
              <input
                class="form-input form-control-full"
                v-model="form.teacher_name"
                placeholder="kézzel kitöltve"
              />
            </label>
            <label class="form-field">
              <span>Hangszer</span>
              <input
                class="form-input form-control-full"
                v-model="form.teacher_instrument"
                placeholder="kézzel kitöltve"
              />
            </label>
          </div>
          <div v-else class="hint">
            Tanár mezők akkor kellenek, ha a címzett: <strong>Oktató</strong>.
          </div>

          <button class="btn" type="submit" :disabled="is_submitting || !auth_store.token">
            {{ is_submitting ? 'Mentés…' : 'Mentés' }}
          </button>
          <p v-if="!auth_store.token" class="text-error" role="status">A beküldéshez jelentkezz be.</p>
          <p v-if="submit_error" class="text-error" role="alert">{{ submit_error }}</p>
          <p v-if="submit_success" class="text-success" role="status">Sikeres beküldés.</p>
        </section>

        <section class="entry-col-right">
          <label class="form-field entry-description-field">
            <span>Leírás</span>
            <textarea
              class="form-textarea entry-description-textarea"
              v-model="form.description"
            />
          </label>
        </section>
      </div>
    </form>

    <h2>JSON példa (migrációhoz)</h2>
    <pre class="code-block">{{ JSON.stringify(payload_preview, null, 2) }}</pre>
  </main>
</template>

