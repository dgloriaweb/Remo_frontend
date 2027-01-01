<script setup>
import { interface_language, translate } from '../lib/translations.js'
</script>

<template>
  <svg viewBox="0 0 24 24" role="img">
    <title>{{ translate('modal_warning', 'Warning', interface_language) }}</title>
    <path d="M12 2 23 21H1Z" fill="currentColor" />
    <path d="M12 9v5m0 3v.25" class="warning-mark" />
  </svg>
</template>
