<script setup>
import { computed, ref, watch } from "vue";
import { api_http, pathWithId } from "../lib/http.js";
import { useAuthStore } from "../stores/auth.js";
import DeleteConfirmModal from "../components/DeleteConfirmModal.vue";

import { useCategories } from "../composables/useCategories.js";
import { useEntries } from "../composables/useEntries.js";
import { canDeleteEntry, useEntryActions } from "../composables/useEntryActions.js";
import { useStatuses } from "../composables/useStatuses.js";
import { interface_language, translate } from "../lib/translations.js";

const props = defineProps({ ownOnly: Boolean });
const sort_value = ref(props.ownOnly ? "newest" : "top-votes");
const target_category = ref("all");
const target_status = ref(props.ownOnly ? "all" : "active");
const closed_status_ids = [5, 6]; // Merged, rejected
const { categories, categories_error } = useCategories();
const { statuses, statuses_error } = useStatuses();
const auth_store = useAuthStore();
const { entries, entries_error, entries_loading } = useEntries({ ownOnly: props.ownOnly, token: auth_store.token });
const {
  selected: action_entry, editing, draft, busy, canSave, error: action_error,
  open: openAction, close: closeAction, saveDescription, confirmDelete,
} = useEntryActions(entries);
const edit_dialog = ref(null);
watch(edit_dialog, dialog => dialog?.showModal());
const discussions_by_entry_id = ref({});
const discussions_errors = ref({});
const discussions_loading = ref(false);
const selected_entry = ref(null);
const text = (key, fallback) => translate(key, fallback, interface_language.value);

async function open_entry(idea) {
  selected_entry.value = idea;
  const entry_id = idea.entry_id;
  if (discussions_by_entry_id.value[entry_id] || discussions_errors.value[entry_id]) return;

  discussions_loading.value = true;
  try {
    const response = await api_http.get(pathWithId(import.meta.env.VITE_DISCUSSIONS_PATH, entry_id), {
      headers: auth_store.token ? { Authorization: `Bearer ${auth_store.token}` } : {},
    });
    const discussions = Array.isArray(response.data) ? response.data : response.data.data;
    if (!Array.isArray(discussions)) throw new Error('Unexpected discussions response');
    discussions_by_entry_id.value[entry_id] = discussions;
  } catch (error) {
    discussions_errors.value[entry_id] =
      error.response?.data?.message ?? text('home_discussions_error', 'Could not load discussions.');
  } finally {
    discussions_loading.value = false;
  }
}

function close_entry() {
  selected_entry.value = null;
}

const status_by_id = computed(() => {
  const map = new Map();
  for (const item of statuses.value) map.set(Number(item.status_id), item);
  return map;
});

const category_by_id = computed(() => {
  const map = new Map();
  for (const item of categories.value) map.set(Number(item.category_id), item);
  return map;
});

function descriptionPreview(description) {
  const chars = Array.from(description ?? "");
  return chars.length > 200 ? chars.slice(0, 199).join("") + "…" : description;
}

const ideas = computed(() => {
  return entries.value.map((entry) => {
    const entry_id = Number(entry.entry_id);
    const category_id = Number(entry.category_id);
    const category = category_by_id.value.get(category_id);
    const status = status_by_id.value.get(Number(entry.status_id));
    const vote_count = entry.votes_count ?? entry.votes?.length ?? (props.ownOnly ? null : 0);
    const discussion_count = entry.discussions_count ?? entry.discussions?.length ?? 0;

    return {
      entry_id,
      title: entry.title,
      type: entry.type,
      description: entry.description,
      member_id: Number(entry.member_id),
      user_name: props.ownOnly
        ? auth_store.user?.name?.trim() || text("my_content_you", "You")
        : entry.member?.user?.name?.trim() || text("home_anonymous", "Anonymous"),
      category_id,
      category_label: category?.name ?? String(category_id),
      votes: vote_count,
      show_delete: canDeleteEntry(entry),
      status_id: Number(entry.status_id),
      status_label: status?.label ?? "—",
      comments_count: discussion_count,
      created_at: entry.created_at,
      teacher_name: entry.teacher_name,
      teacher_instrument: entry.teacher_instrument,
    };
  });
});

const can_sort_by_votes = computed(() => ideas.value.every(idea => idea.votes != null));

const filtered_ideas = computed(() => {
  const category_id = target_category.value === "all" ? null : Number(target_category.value);

  return ideas.value.filter((idea) => {
    if (category_id !== null && idea.category_id !== category_id) return false;
    if (target_status.value === "active") return !closed_status_ids.includes(idea.status_id);
    return target_status.value === "all" || idea.status_id === Number(target_status.value);
  });
});

const sorted_ideas = computed(() => {
  const items = [...filtered_ideas.value];
  const sort = sort_value.value;

  items.sort((a, b) => {
    const votes_a = Number(a.votes);
    const votes_b = Number(b.votes);
    const date_a = new Date(a.created_at).getTime();
    const date_b = new Date(b.created_at).getTime();

    switch (sort) {
      case "top-votes":
        return votes_b - votes_a;
      case "lowest-votes":
        return votes_a - votes_b;
      case "newest":
        return date_b - date_a;
      case "oldest":
        return date_a - date_b;
      default:
        return 0;
    }
  });

  return items;
});
</script>

<template>
  <main class="page">
    <header class="home-header">
      <RouterLink v-if="!auth_store.user || !auth_store.token" to="/login" class="home-login-prompt">
        {{ text('home_login_prompt', 'Please sign in to submit an idea') }}
      </RouterLink>
    </header>

    <section class="home-content">
      <div class="home-section-header">
        <h2>{{ ownOnly ? text('my_content', 'My Content') : text('entries_page_heading', 'Ideas and suggestions') }}
        </h2>
        <RouterLink v-if="auth_store.user && auth_store.token" class="btn btn-secondary" to="/add_entry"
          :aria-label="text('new_feedback', 'New feedback')" :title="text('new_feedback', 'New feedback')">
          <span>{{ text('new_feedback', 'New feedback') }}</span>
        </RouterLink>
      </div>
      <p v-if="categories_error" class="text-error" role="alert">{{ categories_error }}</p>
      <p v-if="statuses_error" class="text-error" role="alert">{{ statuses_error }}</p>
      <p v-if="entries_error" class="text-error" role="alert">{{ entries_error }}</p>
      <p v-else-if="entries_loading">{{ text('home_loading_feedback', 'Loading feedback…') }}</p>

      <div class="home-controls">
        <label class="form-field">
          <span>{{ text('home_sort_label', 'Sort by:') }}</span>
          <select class="form-control form-control-full" v-model="sort_value">
            <option value="top-votes" :disabled="!can_sort_by_votes">{{ text('home_sort_most_votes', 'Most votes') }}
            </option>
            <option value="lowest-votes" :disabled="!can_sort_by_votes">
              {{ text('home_sort_fewest_votes', 'Fewest votes') }}</option>
            <option value="newest">{{ text('home_sort_newest', 'Newest first') }}</option>
            <option value="oldest">{{ text('home_sort_oldest', 'Oldest first') }}</option>
          </select>
        </label>

        <label class="form-field">
          <span>{{ text('home_category_label', 'Category:') }}</span>
          <select class="form-control form-control-full" v-model="target_category">
            <option value="all">{{ text('home_filter_all', 'All') }}</option>
            <option v-for="cat in categories" :key="cat.category_id" :value="String(cat.category_id)">
              {{ cat.name }}
            </option>
          </select>
        </label>

        <label class="form-field">
          <span>{{ text('home_status_label', 'Status:') }}</span>
          <select class="form-control form-control-full" v-model="target_status">
            <option value="active">{{ text('home_filter_active', 'Active') }}</option>
            <option value="all">{{ text('home_filter_all', 'All') }}</option>
            <option v-for="st in statuses" :key="st.status_id" :value="String(st.status_id)">
              {{ st.label }}
            </option>
          </select>
        </label>
      </div>

      <section v-if="selected_entry" class="entry-detail card">
        <button class="btn btn-secondary entry-detail-back" type="button" @click="close_entry">←
          {{ text('home_back_to_list', 'Back to list') }}</button>
        <h2>{{ selected_entry.title }}</h2>
        <p><strong>{{ text('home_type_label', 'Type:') }}</strong> {{ selected_entry.type }}</p>
        <p><strong>{{ text('home_submitted_by', 'Submitted by:') }}</strong> {{ selected_entry.user_name }}</p>
        <p><strong>{{ text('home_category_label', 'Category:') }}</strong> {{ selected_entry.category_label }}</p>
        <p><strong>{{ text('home_status_label', 'Status:') }}</strong> {{ selected_entry.status_label }}</p>
        <p v-if="selected_entry.votes != null"><strong>{{ text('home_vote_count', 'Votes:') }}</strong>
          {{ selected_entry.votes }}</p>
        <p><strong>{{ text('home_submitted_at', 'Submitted:') }}</strong>
          {{ new Date(selected_entry.created_at).toLocaleString(interface_language) }}</p>
        <p class="entry-detail-description">{{ selected_entry.description }}</p>
        <p v-if="selected_entry.teacher_name"><strong>{{ text('home_teacher_label', 'Teacher:') }}</strong>
          {{ selected_entry.teacher_name }} · {{ selected_entry.teacher_instrument }}</p>

        <h3>{{ text('home_comments_heading', 'Comments') }}</h3>
        <p v-if="discussions_loading">{{ text('home_loading_comments', 'Loading comments…') }}</p>
        <p v-else-if="discussions_errors[selected_entry.entry_id]" class="text-error" role="alert">
          {{ discussions_errors[selected_entry.entry_id] }}
        </p>
        <template v-else>
          <article v-for="discussion in discussions_by_entry_id[selected_entry.entry_id] ?? []"
            :key="discussion.discussion_id" class="discussion-item">
            <strong>{{ discussion.author_name ?? discussion.member?.name ?? '—' }}</strong>
            <p>{{ discussion.comment }}</p>
            <small>{{ new Date(discussion.created_at).toLocaleString() }}</small>
          </article>
          <p v-if="discussions_by_entry_id[selected_entry.entry_id]?.length === 0">
            {{ text('home_no_comments', 'No comments yet.') }}</p>
        </template>
      </section>

      <div v-else-if="!ownOnly" class="home-card-grid">
        <article v-for="idea in sorted_ideas" :key="idea.entry_id" class="home-card">
          <h3><button class="entry-title-button" type="button" @click="open_entry(idea)">{{ idea.title }}</button></h3>
          <p>
          <p><strong>{{ text('home_submitted_by', 'Submitted by:') }} {{ idea.user_name }}</strong></p>
          </p>
          <p><strong>{{ text('home_category_label', 'Category:') }}</strong> {{ idea.category_label }}</p>
          <p><strong>{{ text('home_vote_count', 'Votes:') }}</strong> {{ idea.votes }}</p>
          <p><strong>{{ text('home_status_label', 'Status:') }}</strong> {{ idea.status_label }}</p>
          <p>
            <button class="entry-title-button" type="button" @click="open_entry(idea)">
              💬 {{ idea.comments_count }} {{ text('home_comments_heading', 'Comments') }} ·
              {{ text('home_details', 'Details') }}
            </button>
          </p>
        </article>
      </div>
      <p v-if="!entries_loading && !entries_error && sorted_ideas.length === 0">
        {{ text('home_no_feedback', 'There is no feedback to display yet.') }}</p>
    </section>

  </main>
</template>
