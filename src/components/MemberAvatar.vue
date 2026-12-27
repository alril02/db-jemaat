<template>
  <q-avatar :size="size" :class="{ 'bg-grey-3 text-grey-7': !src }">
    <img v-if="src" :src="src" :alt="name" style="object-fit: cover;" />
    <q-icon v-else name="person" />
  </q-avatar>
</template>

<script setup>
import { computed } from 'vue'
import { cleanPhoto } from 'src/utils/photo'

const props = defineProps({
  photo: {
    type: String,
    default: ''
  },
  name: {
    type: String,
    default: 'Foto jemaat'
  },
  size: {
    type: String,
    default: '40px'
  }
})

const src = computed(() => cleanPhoto(props.photo))
</script>
