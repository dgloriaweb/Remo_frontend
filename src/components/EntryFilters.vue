<script setup>
import { interface_language, translate } from '../lib/translations.js'

defineProps({
  categories: { type: Array, required: true },
  statuses: { type: Array, required: true },
})
const target_category = defineModel('category', { type: String, required: true })
const target_status = defineModel('status', { type: String, required: true })
const text = (key, fallback) => translate(key, fallback, interface_language.value)
</script>

<template>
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
</template>
