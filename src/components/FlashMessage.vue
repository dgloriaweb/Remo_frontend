<script setup>
import { flash } from '../lib/flash.js'
</script>

<template>
  <div v-if="flash" class="flash-message" :data-type="flash.type"
    :role="flash.type === 'error' ? 'alert' : 'status'">
    {{ flash.message }}
  </div>
</template>
