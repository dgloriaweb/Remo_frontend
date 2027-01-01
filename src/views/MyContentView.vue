<script setup>
import { computed, ref, watch } from "vue";
import { useAuthStore } from "../stores/auth.js";
import DeleteConfirmModal from "../components/DeleteConfirmModal.vue";
import { useCategories } from "../composables/useCategories.js";
import { useEntries } from "../composables/useEntries.js";
import { canDeleteEntry, useEntryActions } from "../composables/useEntryActions.js";
import { useStatuses } from "../composables/useStatuses.js";
import { interface_language, translate } from "../lib/translations.js";

const props = defineProps({
  ownOnly: { type: Boolean, default: true },
});

const { categories } = useCategories();
const { statuses } = useStatuses();
const auth_store = useAuthStore();
const { entries } = useEntries({ ownOnly: props.ownOnly, token: auth_store.token });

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

function open_entry(idea) {
  console.log("Selected entry:", idea);
}

function descriptionPreview(description) {
  const chars = Array.from(description ?? "");
  return chars.length > 200 ? chars.slice(0, 199).join("") + "…" : description;
}

const status_by_id = computed(() => {
  const map = new Map();
  for (const item of statuses.value ?? []) map.set(Number(item.status_id), item);
  return map;
});

const category_by_id = computed(() => {
  const map = new Map();
  for (const item of categories.value ?? []) map.set(Number(item.category_id), item);
  return map;
});

const sorted_ideas = computed(() => {
  return (entries.value ?? [])
    .map((entry) => {
      const category_id = Number(entry.category_id);
      const category = category_by_id.value.get(category_id);
      const status = status_by_id.value.get(Number(entry.status_id));

      return {
        entry_id: Number(entry.entry_id),
        title: entry.title,
        description: entry.description,
        category_label: category?.name ?? String(category_id),
        status_label: status?.label ?? "—",
        show_delete: canDeleteEntry(entry),
        created_at: entry.created_at,
      };
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
});
</script>


<template>
    <section class="home-content">
        <div class="content-grid" tabindex="0" role="region" :aria-label="text('my_content', 'My Content')">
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
                                @click="open_entry(idea)">{{ idea.title }}</button>
                            <div>{{ descriptionPreview(idea.description) }}</div>
                        </td>
                        <td>{{ idea.category_label }}</td>
                        <td>{{ idea.status_label }}</td>
                        <td>{{ new Date(idea.created_at).toLocaleDateString(interface_language) }}</td>
                        <td>
                            <div class="content-actions">
                                <button type="button" class="btn btn-secondary" :disabled="busy || !auth_store.token"
                                    @click="openAction(idea.entry_id, 'edit')">
                                    {{ text('my_content_edit', 'Edit') }}
                                </button>
                                <button v-if="idea.show_delete" type="button" class="btn btn-danger"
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
    <DeleteConfirmModal v-if="ownOnly && action_entry && !editing"
        :title="text('entry_delete_title', 'Delete feedback?')" :record-name="action_entry.title"
        :description="action_entry.description" :busy="busy" @cancel="closeAction" @confirm="confirmDelete" />
    <dialog v-if="ownOnly && action_entry && editing" ref="edit_dialog" class="confirm-modal"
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
</template>
