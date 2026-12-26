<script setup>
import { interface_language, translate } from '../lib/translations.js'

const user_management_placeholder = () =>
  translate('users_management_placeholder', 'User management is not set up yet.', interface_language.value)
</script>

<template>
  <main class="page">
    <h1>Users</h1>
    <p class="hint">{{ user_management_placeholder() }}</p>
  </main>
</template>
