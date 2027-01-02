<script setup>
import { computed, ref } from "vue";
import { useAuthStore } from "../stores/auth.js";
import EntryFilters from "../components/EntryFilters.vue";
import EntryDetail from "../components/EntryDetail.vue";
import { useEntryList } from "../composables/useEntryList.js";
import { interface_language, translate } from "../lib/translations.js";

const sort_value = ref("top-votes");
const auth_store = useAuthStore();
const {
  categories, categories_error, statuses, statuses_error,
  entries_error, entries_loading,
  target_category, target_status, filtered_ideas, selected_id, selected_entry,
} = useEntryList();
const text = (key, fallback) => translate(key, fallback, interface_language.value);
const author = idea => idea.member?.user?.name?.trim() || text("home_anonymous", "Anonymous");

const sorted_ideas = computed(() => {
  const items = [...filtered_ideas.value];
  const sort = sort_value.value;

  items.sort((a, b) => {
    const votes_a = Number(a.vote_count);
    const votes_b = Number(b.vote_count);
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
        <h2>{{ text('entries_page_heading', 'Ideas and suggestions') }}</h2>
        <RouterLink v-if="auth_store.user && auth_store.token" class="btn btn-secondary" to="/add_entry"
          :aria-label="text('new_feedback', 'New feedback')" :title="text('new_feedback', 'New feedback')">
          <span>{{ text('new_feedback', 'New feedback') }}</span>
        </RouterLink>
      </div>
      <p v-if="categories_error" class="text-error" role="alert">{{ categories_error }}</p>
      <p v-if="statuses_error" class="text-error" role="alert">{{ statuses_error }}</p>
      <p v-if="entries_error" class="text-error" role="alert">{{ entries_error }}</p>
      <p v-else-if="entries_loading">{{ text('home_loading_feedback', 'Loading feedback…') }}</p>

      <div v-if="!selected_entry" class="home-controls">
        <label class="form-field">
          <span>{{ text('home_sort_label', 'Sort by:') }}</span>
          <select class="form-control form-control-full" v-model="sort_value">
            <option value="top-votes">{{ text('home_sort_most_votes', 'Most votes') }}
            </option>
            <option value="lowest-votes">
              {{ text('home_sort_fewest_votes', 'Fewest votes') }}</option>
            <option value="newest">{{ text('home_sort_newest', 'Newest first') }}</option>
            <option value="oldest">{{ text('home_sort_oldest', 'Oldest first') }}</option>
          </select>
        </label>

        <EntryFilters v-model:category="target_category" v-model:status="target_status"
          :categories="categories" :statuses="statuses" />
      </div>

      <EntryDetail v-if="selected_entry" :entry="selected_entry" :author="author(selected_entry)"
        @close="selected_id = null" />

      <div v-else class="home-card-grid">
        <article v-for="idea in sorted_ideas" :key="idea.entry_id" class="home-card">
          <h3><button class="entry-title-button" type="button" @click="selected_id = idea.entry_id">{{ idea.title }}</button></h3>
          <p><strong>{{ text('home_submitted_by', 'Submitted by:') }} {{ author(idea) }}</strong></p>
          <p><strong>{{ text('home_category_label', 'Category:') }}</strong> {{ idea.category_label }}</p>
          <p><strong>{{ text('home_vote_count', 'Votes:') }}</strong> {{ idea.vote_count }}</p>
          <p><strong>{{ text('home_status_label', 'Status:') }}</strong> {{ idea.status_label }}</p>
          <p>
            <button class="entry-title-button" type="button" @click="selected_id = idea.entry_id">
              💬 {{ idea.comments_count }} {{ text('home_comments_heading', 'Comments') }} ·
              {{ text('home_details', 'Details') }}
            </button>
          </p>
        </article>
      </div>
      <p v-if="!selected_entry && !entries_loading && !entries_error && sorted_ideas.length === 0">
        {{ text('home_no_feedback', 'There is no feedback to display yet.') }}</p>
    </section>

  </main>
</template>
