import { ref } from 'vue'
import { Dark } from 'quasar'

const STORAGE_KEY = 'db-jemaat:theme'

// value: nilai untuk Quasar Dark ('auto' = mengikuti sistem)
export const THEME_OPTIONS = [
  { name: 'light', label: 'Terang', icon: 'light_mode', value: false },
  { name: 'dark', label: 'Gelap', icon: 'dark_mode', value: true },
  { name: 'system', label: 'Ikuti Sistem', icon: 'brightness_auto', value: 'auto' },
]

const findTheme = (name) =>
  THEME_OPTIONS.find((option) => option.name === name) ?? THEME_OPTIONS[2]

export const currentTheme = ref('system')

export const setTheme = (name) => {
  const theme = findTheme(name)
  currentTheme.value = theme.name
  Dark.set(theme.value)
  localStorage.setItem(STORAGE_KEY, theme.name)
}

export const initTheme = () => setTheme(localStorage.getItem(STORAGE_KEY))
