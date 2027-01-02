import { computed, ref } from 'vue'
import { useCategories } from './useCategories.js'
import { useStatuses } from './useStatuses.js'
import { useEntries } from './useEntries.js'

export function useEntryList(options) {
  const { categories, categories_error } = useCategories()
  const { statuses, statuses_error } = useStatuses()
  const { entries, entries_error, entries_loading } = useEntries(options)

  const categoryNames = computed(() =>
    new Map(categories.value.map(item => [Number(item.category_id), item.name])))
  const statusLabels = computed(() =>
    new Map(statuses.value.map(item => [Number(item.status_id), item.label])))

  const ideas = computed(() => entries.value.map(entry => ({
    ...entry,
    entry_id: Number(entry.entry_id),
    category_id: Number(entry.category_id),
    category_label: categoryNames.value.get(Number(entry.category_id)) ?? String(entry.category_id),
    status_label: statusLabels.value.get(Number(entry.status_id)) ?? '—',
    vote_count: entry.votes_count ?? entry.votes?.length ?? (options?.ownOnly ? null : 0),
    comments_count: entry.discussions_count ?? entry.discussions?.length ?? 0,
  })))

  const target_category = ref('all')
  const target_status = ref('active')
  const filtered_ideas = computed(() => ideas.value.filter(idea => {
    if (target_category.value !== 'all' && idea.category_id !== Number(target_category.value)) return false
    const status = Number(idea.status_id)
    if (target_status.value === 'active') return status !== 5 && status !== 6
    return target_status.value === 'all' || status === Number(target_status.value)
  }))

  const selected_id = ref(null)
  const selected_entry = computed(() => ideas.value.find(idea => idea.entry_id === selected_id.value))

  return {
    categories, categories_error, statuses, statuses_error,
    entries, entries_error, entries_loading,
    target_category, target_status, filtered_ideas, selected_id, selected_entry,
  }
}
