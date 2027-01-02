<script setup>
import { computed, ref, watch } from "vue";
import { useAuthStore } from "../stores/auth.js";
import DeleteConfirmModal from "../components/DeleteConfirmModal.vue";
import EntryFilters from "../components/EntryFilters.vue";
import EntryDetail from "../components/EntryDetail.vue";
import { useEntryList } from "../composables/useEntryList.js";
import { canModifyEntry, useEntryActions } from "../composables/useEntryActions.js";
import { interface_language, translate } from "../lib/translations.js";

const auth_store = useAuthStore();
const {
  categories, categories_error, statuses, statuses_error, entries, entries_error, entries_loading,
  target_category, target_status, filtered_ideas, selected_id, selected_entry,
} = useEntryList({ ownOnly: true, token: auth_store.token });

const {
  selected: action_entry,
  editing,
  draft,
  busy,
  canSave,
  error: action_error,
  open: openAction,
  close: closeAction,
  saveDescription,
  confirmDelete,
} = useEntryActions(entries);

const edit_dialog = ref(null);
watch(edit_dialog, (dialog) => {
  if (dialog && !dialog.open) dialog.showModal();
});

const text = (key, fallback) => translate(key, fallback, interface_language.value);

function descriptionPreview(description) {
  const chars = Array.from(description ?? "");
  return chars.length > 200 ? chars.slice(0, 199).join("") + "…" : description;
}

const sorted_ideas = computed(() =>
  [...filtered_ideas.value].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
);
</script>

<template>
  <main class="page">
    <section class="home-content">
        <div class="home-section-header">
            <h2>{{ text('my_content', 'My Content') }}</h2>
            <RouterLink class="btn btn-secondary" to="/add_entry">{{ text('new_feedback', 'New feedback') }}</RouterLink>
        </div>
        <p v-if="categories_error" class="text-error" role="alert">{{ categories_error }}</p>
        <p v-if="statuses_error" class="text-error" role="alert">{{ statuses_error }}</p>
        <div v-if="!selected_entry" class="home-controls">
          <EntryFilters v-model:category="target_category" v-model:status="target_status"
            :categories="categories" :statuses="statuses" />
        </div>
        <p v-if="entries_error" class="text-error" role="alert">{{ entries_error }}</p>
        <p v-else-if="entries_loading">{{ text('home_loading_feedback', 'Loading feedback…') }}</p>
        <EntryDetail v-else-if="selected_entry" :entry="selected_entry"
            :author="auth_store.user?.name?.trim() || text('my_content_you', 'You')" @close="selected_id = null" />
        <p v-else-if="!sorted_ideas.length">{{ text('home_no_feedback', 'There is no feedback to display yet.') }}</p>
        <div v-else class="content-grid" tabindex="0" role="region" :aria-label="text('my_content', 'My Content')">
            <table>
                <thead>
                    <tr>
                        <th scope="col">{{ text('entry_title', 'Title') }}</th>
                        <th scope="col">{{ text('my_content_category', 'Category') }}</th>
                        <th scope="col">{{ text('my_content_status', 'Status') }}</th>
                        <th scope="col">{{ text('my_content_date', 'Submitted') }}</th>
                        <th scope="col">{{ text('my_content_actions', 'Actions') }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="idea in sorted_ideas" :key="idea.entry_id">
                        <td>
                            <button class="entry-title-button" type="button"
                                @click="selected_id = idea.entry_id">{{ idea.title }}</button>
                            <div>{{ descriptionPreview(idea.description) }}</div>
                        </td>
                        <td>{{ idea.category_label }}</td>
                        <td>{{ idea.status_label }}</td>
                        <td>{{ new Date(idea.created_at).toLocaleDateString(interface_language) }}</td>
                        <td>
                            <div v-if="canModifyEntry(idea)" class="content-actions">
                                <button type="button" class="btn btn-secondary" :disabled="busy || !auth_store.token"
                                    @click="openAction(idea.entry_id, 'edit')">
                                    {{ text('my_content_edit', 'Edit') }}
                                </button>
                                <button type="button" class="btn btn-danger"
                                    :disabled="busy || !auth_store.token" @click="openAction(idea.entry_id, 'delete')">
                                    {{ text('modal_delete', 'Delete') }}
                                </button>
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
    <DeleteConfirmModal v-if="action_entry && !editing"
        :title="text('entry_delete_title', 'Delete feedback?')" :record-name="action_entry.title"
        :description="action_entry.description" :busy="busy" @cancel="closeAction" @confirm="confirmDelete" />
    <dialog v-if="action_entry && editing" ref="edit_dialog" class="confirm-modal"
        aria-labelledby="edit-heading" @cancel.prevent="!busy && closeAction()">
        <h2 id="edit-heading">{{ text('entry_edit_title', 'Edit feedback') }}</h2>
        <p><strong>{{ action_entry.title }}</strong></p>
        <form method="dialog" @submit.prevent="saveDescription">
            <label class="form-field">
                {{ text('entry_description', 'Description') }}
                <textarea v-model="draft" class="form-control form-control-full form-textarea" required rows="8"
                    :readonly="busy" :aria-invalid="!!action_error" />
            </label>
            <p v-if="action_error" class="field-error" role="alert">{{ action_error }}</p>
            <button type="button" class="btn btn-secondary" autofocus :disabled="busy" @click="closeAction">
                {{ text('modal_cancel', 'Cancel') }}
            </button>
            <button type="submit" class="btn btn-primary" :disabled="busy || !canSave">
                {{ busy ? text('entry_saving', 'Saving…') : text('entry_save', 'Save') }}
            </button>
        </form>
    </dialog>
  </main>
</template>
