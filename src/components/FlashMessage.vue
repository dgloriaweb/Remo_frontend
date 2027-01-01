<script setup>
import { dismissFlash, flash } from '../lib/flash.js'
import { interface_language, translate } from '../lib/translations.js'
</script>

<template>
  <div v-if="flash" :key="flash.id" class="flash-message" :data-type="flash.type"
    :style="{ '--flash-duration': flash.duration_ms + 'ms' }">
    <span :role="flash.type === 'error' ? 'alert' : 'status'">{{ flash.message }}</span>
    <button type="button" class="flash-close" :aria-label="translate('close', 'Close', interface_language)"
      @click="dismissFlash">×</button>
  </div>
</template>
