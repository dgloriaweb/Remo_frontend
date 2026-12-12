<script setup>
import { available_translation_languages, interface_language } from '../lib/translations.js'
</script>

<template>
  <label class="header-language-control">
    <span class="visually-hidden">Interface language</span>
    <select v-model="interface_language" class="header-language-select" aria-label="Interface language">
      <option v-for="language in available_translation_languages" :key="language" :value="language">
        {{ language.toUpperCase() }}
      </option>
    </select>
  </label>
</template>
