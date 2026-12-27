<template>
  <q-layout view="lHh LpR fFf" class="app-shell">
    <q-header elevated class="app-header">
      <q-toolbar class="app-toolbar">
        <q-btn
          flat
          dense
          round
          icon="menu"
          aria-label="Menu"
          @click="toggleLeftDrawer"
        />

        <q-avatar size="32px" class="q-ml-sm app-logo">
          <q-icon name="account_balance" />
        </q-avatar>

        <q-toolbar-title class="text-weight-bold q-ml-sm">
          DB Jemaat
        </q-toolbar-title>

        <q-space />

        <q-input
          v-model="search"
          dense
          outlined
          rounded
          placeholder="Cari jemaat, keluarga, atau wilayah"
          class="app-search"
        >
          <template #prepend>
            <q-icon name="search" />
          </template>
        </q-input>

        <ThemeSwitcher class="q-ml-sm" />
        <q-btn flat round icon="help_outline" aria-label="Bantuan" class="q-ml-sm" />
        <q-btn flat round icon="notifications" aria-label="Notifikasi" />

        <q-btn flat round class="q-ml-md" aria-label="Profil" to="/profile">
          <MemberAvatar size="36px" :photo="sessionStore.currentUser?.photo" name="Foto profil" />
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="leftDrawerOpen"
      show-if-above
      bordered
      class="app-drawer"
      :width="280"
    >
      <q-scroll-area class="fit">
        <q-list padding class="q-gutter-y-sm">
          <q-item-label header class="text-grey-7">
            Navigasi Utama
          </q-item-label>

          <q-item
            v-for="item in navItems"
            :key="item.label"
            clickable
            v-ripple
            :to="item.to"
            :exact="item.exact"
            :disable="item.disabled"
            exact-active-class="app-nav-active"
            :class="{
              'app-nav-disabled': item.disabled,
              'app-nav-active': route.path.startsWith(`${item.to}/`)
            }"
          >
            <q-item-section avatar>
              <q-icon :name="item.icon" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ item.label }}</q-item-label>
              <q-item-label caption>{{ item.caption }}</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>

        <div class="q-pa-md">
          <q-card flat bordered class="app-side-card">
            <q-card-section>
              <div class="text-subtitle2 text-weight-medium">Ringkasan Cepat</div>
              <div class="text-caption text-grey-6">{{ lastUpdate ? `Update terakhir ${lastUpdate}` : 'Belum ada data' }}</div>
            </q-card-section>
            <q-separator />
            <q-card-section class="row items-center justify-between">
              <div>
                <div class="text-caption text-grey-6">Kehadiran Minggu Ini</div>
                <div class="text-h6 text-weight-bold">{{ attendance === null ? '-' : `${attendance}%` }}</div>
                <div v-if="attendance === null" class="text-caption text-grey-6">Belum ada sesi</div>
              </div>
              <q-icon name="insights" size="28px" color="primary" />
            </q-card-section>
          </q-card>
        </div>

        <div class="q-pa-md">
          <q-card flat bordered class="app-profile">
            <q-card-section class="row items-center no-wrap cursor-pointer" @click="router.push('/profile')">
              <MemberAvatar size="44px" :photo="sessionStore.currentUser?.photo" name="Foto profil" />
              <div class="q-ml-md">
                <div class="text-subtitle2 text-weight-medium">{{ sessionStore.currentUser?.fullName }}</div>
                <div class="text-caption text-grey-6">{{ sessionStore.currentUser?.roleName }}</div>
              </div>
            </q-card-section>
            <q-card-actions align="between">
              <q-btn flat color="primary" label="Profil" to="/profile" />
              <q-btn flat color="negative" label="Keluar" @click="sessionStore.lock()" />
            </q-card-actions>
          </q-card>
        </div>
      </q-scroll-area>
    </q-drawer>

    <q-page-container>
      <router-view :key="route.path" />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import ThemeSwitcher from 'components/ThemeSwitcher.vue'
import MemberAvatar from 'components/MemberAvatar.vue'
import { useSessionStore } from 'stores/session'
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getRecentActivities, getWeeklyAttendance } from 'src/services/summaryService'
import { formatDbDateTime } from 'src/utils/datetime'

const leftDrawerOpen = ref(false)
const search = ref('')

const route = useRoute()
const router = useRouter()
const sessionStore = useSessionStore()
const lastUpdate = ref('')
const attendance = ref(null)

const loadSummary = async () => {
  try {
    const [latest] = await getRecentActivities(1)
    lastUpdate.value = formatDbDateTime(latest?.time)
    attendance.value = await getWeeklyAttendance()
  } catch (error) {
    console.error(error)
  }
}

// Segarkan saat pindah halaman atau menu samping dibuka.
watch([() => route.path, leftDrawerOpen], loadSummary, { immediate: true })

const navItems = [
  {
    label: 'Dashboard',
    caption: 'Ringkasan dan statistik',
    icon: 'dashboard',
    to: '/',
    exact: true
  },
  {
    label: 'Data Jemaat',
    caption: 'Profil dan keluarga',
    icon: 'groups',
    to: '/data-jemaat'
  },
  {
    label: 'Data Keluarga',
    caption: 'Manajemen keluarga jemaat',
    icon: 'home',
    to: '/keluarga'
  },
  {
    label: 'Wilayah',
    caption: 'Manajemen rayon wilayah',
    icon: 'map',
    to: '/wilayah'
  },
  {
    label: 'Sesi Ibadah',
    caption: 'Event & Presensi Jemaat',
    icon: 'event',
    to: '/events',
    disabled: false
  },
  {
    label: 'Keuangan',
    caption: 'Persembahan & kas',
    icon: 'account_balance_wallet',
    to: '/',
    disabled: true
  },
  {
    label: 'Pengaturan',
    caption: 'Akun dan sistem',
    icon: 'settings',
    to: '/settings'
  }
]

function toggleLeftDrawer () {
  leftDrawerOpen.value = !leftDrawerOpen.value
}
</script>
