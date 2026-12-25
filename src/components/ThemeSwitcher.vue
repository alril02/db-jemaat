<template>
  <q-btn flat round :icon="activeIcon" aria-label="Ganti tema">
    <q-tooltip>Tema tampilan</q-tooltip>
    <q-menu auto-close anchor="bottom right" self="top right">
      <q-list style="min-width: 200px">
        <q-item
          v-for="option in THEME_OPTIONS"
          :key="option.name"
          clickable
          :active="currentTheme === option.name"
          @click="setTheme(option.name)"
        >
          <q-item-section avatar>
            <q-icon :name="option.icon" />
          </q-item-section>
          <q-item-section>{{ option.label }}</q-item-section>
          <q-item-section v-if="currentTheme === option.name" side>
            <q-icon name="check" color="primary" />
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup>
import { computed } from 'vue'
import { THEME_OPTIONS, currentTheme, setTheme } from 'src/utils/theme'

const activeIcon = computed(
  () => THEME_OPTIONS.find((option) => option.name === currentTheme.value)?.icon,
)
</script>
