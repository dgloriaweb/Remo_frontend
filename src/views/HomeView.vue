<script setup>
import { computed, ref } from "vue";
import { api_http } from "../lib/http.js";
import { useAuthStore } from "../stores/auth.js";

import { useCategories } from "../composables/useCategories.js";
import { useEntries } from "../composables/useEntries.js";
import { useStatuses } from "../composables/useStatuses.js";
import { useUserGroups } from "../composables/useUserGroups.js";

const sort_value = ref("top-votes");
const target_category = ref("all");
const target_status = ref("all");
const { categories, categories_error } = useCategories();
const { statuses, statuses_error } = useStatuses();
const { user_groups, user_groups_error } = useUserGroups();
const { entries, entries_error, entries_loading } = useEntries();
const discussions_by_entry_id = ref({});
const discussions_errors = ref({});
const discussions_loading = ref(false);
const selected_entry = ref(null);
const auth_store = useAuthStore();

async function open_entry(idea) {
  selected_entry.value = idea;
  const entry_id = idea.entry_id;
  if (discussions_by_entry_id.value[entry_id] || discussions_errors.value[entry_id]) return;

  discussions_loading.value = true;
  try {
    const response = await api_http.get(`/entries/${entry_id}/discussions`, {
      headers: auth_store.token ? { Authorization: `Bearer ${auth_store.token}` } : {},
    });
    const discussions = Array.isArray(response.data) ? response.data : response.data.data;
    if (!Array.isArray(discussions)) throw new Error('Unexpected discussions response');
    discussions_by_entry_id.value[entry_id] = discussions;
  } catch (error) {
    discussions_errors.value[entry_id] =
      error.response?.data?.message ?? 'Could not load discussions.';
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

const user_group_by_id = computed(() => {
  const map = new Map();
  for (const item of user_groups.value) map.set(Number(item.user_group_id), item);
  return map;
});

const category_by_id = computed(() => {
  const map = new Map();
  for (const item of categories.value) map.set(Number(item.category_id), item);
  return map;
});

const ideas = computed(() => {
  return entries.value.map((entry) => {
    const entry_id = Number(entry.entry_id);
    const user_group_id = Number(entry.user_group_id);
    const user_group = user_group_by_id.value.get(user_group_id);
    const category_id = Number(entry.category_id);
    const category = category_by_id.value.get(category_id);
    const status = status_by_id.value.get(Number(entry.status_id));
    const vote_count = entry.votes_count ?? entry.votes?.length ?? 0;
    const discussion_count = entry.discussions_count ?? entry.discussions?.length ?? 0;

    return {
      entry_id,
      title: entry.title,
      type: entry.type,
      description: entry.description,
      member_id: Number(entry.member_id),
      user_name: entry.member?.name ?? "—",
      user_group_id,
      user_group_label: user_group?.label ?? String(user_group_id),
      category_id,
      category_label: category?.name ?? String(category_id),
      votes: vote_count,
      status_id: Number(entry.status_id),
      status_label: status?.label ?? "—",
      comments_count: discussion_count,
      created_at: entry.created_at,
      teacher_name: entry.teacher_name,
      teacher_instrument: entry.teacher_instrument,
    };
  });
});

const filtered_ideas = computed(() => {
  const category_id = target_category.value === "all" ? null : Number(target_category.value);
  const status_id = target_status.value === "all" ? null : Number(target_status.value);

  return ideas.value.filter((idea) => {
    if (category_id !== null && idea.category_id !== category_id) return false;
    if (status_id !== null && Number(idea.status_id) !== status_id) return false;
    return true;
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
  <main class="home-page">
    <header class="home-header">
      <h1>Zenelek Pulzus</h1>
      <nav class="home-nav">
        <router-link class="home-nav-link" to="/add_entry"
          >Új visszajelzés</router-link
        >
      </nav>
    </header>

    <section class="home-content">
      <h2>Ötletek és javaslatok</h2>
      <p v-if="categories_error" class="text-error" role="alert">{{ categories_error }}</p>
      <p v-if="statuses_error" class="text-error" role="alert">{{ statuses_error }}</p>
      <p v-if="user_groups_error" class="text-error" role="alert">{{ user_groups_error }}</p>
      <p v-if="entries_error" class="text-error" role="alert">{{ entries_error }}</p>
      <p v-else-if="entries_loading">Visszajelzések betöltése…</p>

      <div class="home-controls">
        <label class="form-field">
          <span>Rendezés:</span>
          <select class="form-select form-control-full" v-model="sort_value">
            <option value="top-votes">Legtöbb szavazat</option>
            <option value="lowest-votes">Legkevesebb szavazat</option>
            <option value="newest">Legújabb elöl</option>
            <option value="oldest">Legrégebbi elöl</option>
          </select>
        </label>

        <label class="form-field">
          <span>Címzett:</span>
          <select class="form-select form-control-full" v-model="target_category">
            <option value="all">Mind</option>
            <option
              v-for="cat in categories"
              :key="cat.category_id"
              :value="String(cat.category_id)"
            >
              {{ cat.name }}
            </option>
          </select>
        </label>

        <label class="form-field">
          <span>Státusz:</span>
          <select class="form-select form-control-full" v-model="target_status">
            <option value="all">Mind</option>
            <option
              v-for="st in statuses"
              :key="st.status_id"
              :value="String(st.status_id)"
            >
              {{ st.label }}
            </option>
          </select>
        </label>
      </div>

      <section v-if="selected_entry" class="entry-detail card">
        <button class="btn entry-detail-back" type="button" @click="close_entry">← Vissza a listához</button>
        <h2>{{ selected_entry.title }}</h2>
        <p><strong>Típus:</strong> {{ selected_entry.type }}</p>
        <p><strong>Beküldte:</strong> {{ selected_entry.user_name }} ({{ selected_entry.user_group_label }})</p>
        <p><strong>Címzett:</strong> {{ selected_entry.category_label }}</p>
        <p><strong>Státusz:</strong> {{ selected_entry.status_label }}</p>
        <p><strong>Szavazatok száma:</strong> {{ selected_entry.votes }}</p>
        <p><strong>Beküldés dátuma:</strong> {{ new Date(selected_entry.created_at).toLocaleString() }}</p>
        <p class="entry-detail-description">{{ selected_entry.description }}</p>
        <p v-if="selected_entry.teacher_name"><strong>Tanár:</strong> {{ selected_entry.teacher_name }} · {{ selected_entry.teacher_instrument }}</p>

        <h3>Hozzászólások</h3>
        <p v-if="discussions_loading">Hozzászólások betöltése…</p>
        <p v-else-if="discussions_errors[selected_entry.entry_id]" class="text-error" role="alert">
          {{ discussions_errors[selected_entry.entry_id] }}
        </p>
        <template v-else>
          <article
            v-for="discussion in discussions_by_entry_id[selected_entry.entry_id] ?? []"
            :key="discussion.discussion_id"
            class="discussion-item"
          >
            <strong>{{ discussion.author_name ?? discussion.member?.name ?? '—' }}</strong>
            <p>{{ discussion.comment }}</p>
            <small>{{ new Date(discussion.created_at).toLocaleString() }}</small>
          </article>
          <p v-if="discussions_by_entry_id[selected_entry.entry_id]?.length === 0">Még nincs hozzászólás.</p>
        </template>
      </section>

      <div v-else class="home-card-grid">
        <article
          v-for="idea in sorted_ideas"
          :key="idea.entry_id"
          class="home-card"
        >
          <h3><button class="entry-title-button" type="button" @click="open_entry(idea)">{{ idea.title }}</button></h3>
          <p>
            <p><strong>Beküldte: {{ idea.user_name }} </strong><span><small>({{ idea.user_group_label }})</small></span></p>
          </p>
          <p><strong>Címzett:</strong> {{ idea.category_label }}</p>
          <p><strong>Szavazatok száma:</strong> {{ idea.votes }}</p>
          <p><strong>Státusz:</strong> {{ idea.status_label }}</p>
          <p>
            <button class="entry-title-button" type="button" @click="open_entry(idea)">
              💬 {{ idea.comments_count }} hozzászólás · Részletek
            </button>
          </p>
        </article>
      </div>
      <p v-if="!entries_loading && !entries_error && sorted_ideas.length === 0">Még nincs megjeleníthető visszajelzés.</p>

      <div class="home-pagination">
        <button class="btn" disabled>Vissza</button>
        <button class="btn" disabled>Tovább</button>
      </div>
    </section>
  </main>
</template>
