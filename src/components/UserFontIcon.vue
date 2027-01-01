<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faLock, faLockOpen, faUserCheck, faUserSlash } from '@fortawesome/free-solid-svg-icons'

defineProps({ name: { type: String, required: true } })
const icons = { lock: faLock, unlock: faLockOpen, disable: faUserSlash, enable: faUserCheck }
</script>

<template>
  <FontAwesomeIcon :icon="icons[name]" />
</template>
