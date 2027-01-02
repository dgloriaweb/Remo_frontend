<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { api_http, pathWithId } from '../lib/http.js'
import { useAuthStore } from '../stores/auth.js'
import { interface_language, translate } from '../lib/translations.js'

const props = defineProps({
  entry: { type: Object, required: true },
  author: { type: String, required: true },
})
defineEmits(['close'])
const auth = useAuthStore()
const text = (key, fallback) => translate(key, fallback, interface_language.value)
const discussions = ref([])
const discussions_loading = ref(true)
const error = ref('')
const request = new AbortController()

onUnmounted(() => request.abort())
onMounted(async () => {
  try {
    const path = pathWithId(import.meta.env.VITE_DISCUSSIONS_PATH, props.entry.entry_id)
    const { data } = await api_http.get(path, {
      headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
      signal: request.signal,
    })
    const rows = Array.isArray(data) ? data : data?.data
    if (!Array.isArray(rows)) throw new Error('Unexpected discussions response')
    discussions.value = rows
  } catch (failure) {
    error.value = failure.response?.data?.message ?? text('home_discussions_error', 'Could not load discussions.')
  } finally {
    discussions_loading.value = false
  }
})
</script>

<template>
  <section class="entry-detail card">
    <button class="btn btn-secondary entry-detail-back" type="button" @click="$emit('close')">←
      {{ text('home_back_to_list', 'Back to list') }}</button>
    <h2>{{ entry.title }}</h2>
    <p><strong>{{ text('home_type_label', 'Type:') }}</strong> {{ entry.type }}</p>
    <p><strong>{{ text('home_submitted_by', 'Submitted by:') }}</strong> {{ author }}</p>
    <p><strong>{{ text('home_category_label', 'Category:') }}</strong> {{ entry.category_label }}</p>
    <p><strong>{{ text('home_status_label', 'Status:') }}</strong> {{ entry.status_label }}</p>
    <p v-if="entry.vote_count != null"><strong>{{ text('home_vote_count', 'Votes:') }}</strong>
      {{ entry.vote_count }}</p>
    <p><strong>{{ text('home_submitted_at', 'Submitted:') }}</strong>
      {{ new Date(entry.created_at).toLocaleString(interface_language) }}</p>
    <p class="entry-detail-description">{{ entry.description }}</p>
    <p v-if="entry.teacher_name"><strong>{{ text('home_teacher_label', 'Teacher:') }}</strong>
      {{ entry.teacher_name }} · {{ entry.teacher_instrument }}</p>

    <h3>{{ text('home_comments_heading', 'Comments') }}</h3>
    <p v-if="discussions_loading">{{ text('home_loading_comments', 'Loading comments…') }}</p>
    <p v-else-if="error" class="text-error" role="alert">
      {{ error }}
    </p>
    <template v-else>
      <article v-for="discussion in discussions"
        :key="discussion.discussion_id" class="discussion-item">
        <strong>{{ discussion.author_name ?? discussion.member?.name ?? '—' }}</strong>
        <p>{{ discussion.comment }}</p>
        <small>{{ new Date(discussion.created_at).toLocaleString() }}</small>
      </article>
      <p v-if="discussions.length === 0">
        {{ text('home_no_comments', 'No comments yet.') }}</p>
    </template>
  </section>
</template>
