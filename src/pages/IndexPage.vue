<template>
  <q-page class="page-dashboard q-pa-md">
    <!-- Page Header -->
    <div class="page-header row items-center justify-between q-col-gutter-sm">
      <div>
        <div class="text-h5 text-weight-bold text-grey-9">Dashboard Jemaat</div>
        <div class="text-caption text-grey-6">
          Ringkasan operasional gereja dan database lokal hari ini
        </div>
      </div>
      <div class="row items-center q-gutter-sm">
        <q-btn
          v-if="!isViewer"
          color="primary"
          unelevated
          icon="person_add"
          label="Tambah Jemaat"
          style="border-radius: 8px;"
          to="/data-jemaat/tambah"
        />
        <q-btn
          outline
          color="primary"
          icon="settings"
          label="Pengaturan Sistem"
          style="border-radius: 8px;"
          to="/settings"
        />
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-center q-pa-xl">
      <q-spinner color="primary" size="40px" />
    </div>

    <!-- Statistics Cards -->
    <div v-else class="row q-col-gutter-md q-mt-md">
      <div class="col-12 col-sm-6 col-md-3" v-for="card in statCards" :key="card.title">
        <q-card class="stat-card shadow-1" flat bordered style="border-radius: 12px; height: 100%;">
          <q-card-section class="row items-center justify-between no-wrap">
            <div>
              <div class="text-caption text-grey-6 text-weight-medium">{{ card.title }}</div>
              <div class="text-h5 text-weight-bold text-grey-9 q-mt-xs">{{ card.value }}</div>
              <div class="text-caption text-weight-medium q-mt-xs" :class="card.trendClass">
                <q-icon :name="card.trendIcon" size="16px" class="q-mr-xs" />
                {{ card.trend }}
              </div>
            </div>
            <q-avatar size="44px" :color="card.iconBg" text-color="white" class="shadow-1">
              <q-icon :name="card.icon" />
            </q-avatar>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Quick Operations & Recent Activities -->
    <div class="row q-col-gutter-lg q-mt-md">
      <!-- Recent Activities -->
      <div class="col-12 col-lg-8">
        <q-card flat bordered class="content-card shadow-1" style="border-radius: 12px;">
          <q-card-section class="row items-center justify-between q-pa-md">
            <div>
              <div class="text-subtitle1 text-weight-bold text-grey-9">Aktivitas Terbaru</div>
              <div class="text-caption text-grey-6">Perubahan data yang tersimpan di SQLite lokal</div>
            </div>
            <q-btn flat color="primary" label="Kelola Data" to="/data-jemaat" style="border-radius: 8px;" />
          </q-card-section>
          <q-separator />
          <q-card-section v-if="activities.length === 0" class="text-center q-py-lg text-grey-6">
            Belum ada aktivitas.
          </q-card-section>
          <q-list v-else padding separator>
            <q-item v-for="activity in activities" :key="activity.key" class="q-py-md">
              <q-item-section avatar>
                <q-avatar :color="activity.color" text-color="white" class="shadow-sm">
                  <q-icon :name="activity.icon" />
                </q-avatar>
              </q-item-section>
              <q-item-section>
                <q-item-label class="text-weight-bold text-grey-8">{{ activity.title }}</q-item-label>
                <q-item-label caption class="text-grey-6">{{ activity.detail }}</q-item-label>
              </q-item-section>
              <q-item-section side class="text-caption text-grey-5">
                {{ activity.time }}
              </q-item-section>
            </q-item>
          </q-list>
        </q-card>
      </div>

      <!-- Schedule and Quick Info -->
      <div class="col-12 col-lg-4">
        <q-card flat bordered class="content-card shadow-1" style="border-radius: 12px;">
          <q-card-section class="q-pa-md">
            <div class="text-subtitle1 text-weight-bold text-grey-9">Jadwal Pelayanan</div>
            <div class="text-caption text-grey-6">Sesi ibadah dan persentase kehadiran jemaat aktif</div>
          </q-card-section>
          <q-separator />
          <q-card-section v-if="schedules.length === 0" class="text-center q-py-lg text-grey-6">
            Belum ada sesi ibadah terjadwal.
          </q-card-section>
          <q-list v-else padding separator>
            <q-item v-for="schedule in schedules" :key="schedule.id" class="q-py-md">
              <q-item-section avatar>
                <q-circular-progress
                  :value="schedule.attendance?.rate ?? 0"
                  :thickness="0.18"
                  size="52px"
                  color="primary"
                  track-color="grey-3"
                  show-value
                  :aria-label="`Kehadiran ${schedule.title}`"
                >
                  <span class="text-caption text-weight-bold text-grey-9">
                    {{ schedule.attendance ? `${schedule.attendance.rate}%` : '-' }}
                  </span>
                  <q-tooltip>
                    {{ schedule.attendance
                      ? `${schedule.attendance.present} dari ${schedule.attendance.members} jemaat aktif hadir`
                      : 'Presensi belum dimulai' }}
                  </q-tooltip>
                </q-circular-progress>
              </q-item-section>
              <q-item-section>
                <q-item-label class="text-weight-bold text-grey-8">{{ schedule.title }}</q-item-label>
                <q-item-label caption class="text-grey-6">{{ schedule.detail }}</q-item-label>
              </q-item-section>
              <q-item-section side class="text-caption text-weight-bold text-primary">
                {{ schedule.time }}
              </q-item-section>
            </q-item>
          </q-list>
        </q-card>

        <q-card flat bordered class="content-card shadow-1 q-mt-md" style="border-radius: 12px;">
          <q-card-section class="q-pa-md">
            <div class="text-subtitle1 text-weight-bold text-grey-9">Pengingat</div>
            <div class="text-caption text-grey-6">Ulang tahun dan pernikahan 30 hari ke depan</div>
          </q-card-section>
          <q-separator />
          <q-card-section v-if="reminders.length === 0" class="text-center q-py-lg text-grey-6">
            Tidak ada ulang tahun atau pernikahan dalam 30 hari ke depan.
          </q-card-section>
          <q-scroll-area v-else :style="{ height: `${Math.min(reminders.length, 4) * 76}px` }">
            <q-list separator>
              <q-item v-for="reminder in reminders" :key="reminder.key" class="q-py-md">
                <q-item-section avatar>
                  <q-avatar :color="reminder.color" text-color="white" :icon="reminder.icon" />
                </q-item-section>
                <q-item-section>
                  <q-item-label class="text-weight-bold text-grey-8">{{ reminder.title }}</q-item-label>
                  <q-item-label caption class="text-grey-6">{{ reminder.detail }}</q-item-label>
                </q-item-section>
                <q-item-section side class="text-caption text-weight-bold text-primary">
                  {{ reminder.when }}
                </q-item-section>
              </q-item>
            </q-list>
          </q-scroll-area>
        </q-card>
      </div>
    </div>

    <!-- Newest Members Section -->
    <q-card flat bordered class="content-card q-mt-lg shadow-1" style="border-radius: 12px;">
      <q-card-section class="row items-center justify-between q-pa-md">
        <div>
          <div class="text-subtitle1 text-weight-bold text-grey-9">Jemaat Baru Terdaftar</div>
          <div class="text-caption text-grey-6">Registrasi jemaat terbaru dalam database lokal</div>
        </div>
        <q-btn flat color="primary" label="Lihat Lengkap" to="/data-jemaat" style="border-radius: 8px;" />
      </q-card-section>
      <q-separator />
      
      <q-card-section v-if="newestMembers.length === 0" class="text-center q-py-lg text-grey-6">
        Belum ada jemaat terdaftar.
      </q-card-section>
      
      <q-card-section v-else class="row q-col-gutter-md q-pa-md">
        <div class="col-12 col-sm-6 col-md-3" v-for="member in newestMembers" :key="member.name">
          <q-card flat bordered class="member-card shadow-sm" style="border-radius: 8px; border-left: 3px solid var(--q-primary);">
            <q-card-section class="q-pa-sm">
              <div class="row items-center no-wrap">
                <MemberAvatar size="36px" class="shadow-sm" :photo="member.photo" />
                <div class="q-ml-sm">
                  <div class="text-subtitle2 text-weight-bold text-grey-9">{{ member.name }}</div>
                  <div class="text-caption text-grey-6">{{ member.area }}</div>
                </div>
              </div>
              <q-separator class="q-my-sm" />
              <div class="row items-center justify-between">
                <span class="text-caption text-grey-6">Status</span>
                <span class="text-caption text-weight-bold text-primary">{{ member.status }}</span>
              </div>
            </q-card-section>
          </q-card>
        </div>
      </q-card-section>
    </q-card>

    <KartuJemaatDialog />
  </q-page>
</template>

<script setup>
import MemberAvatar from 'components/MemberAvatar.vue'
import { computed, onMounted, ref } from 'vue'
import KartuJemaatDialog from 'components/KartuJemaatDialog.vue'
import { useJemaatStore } from 'stores/jemaat'
import { useSessionStore } from 'stores/session'
import { useEventStore } from 'stores/event'
import { formatDbDateTime, toLocalDate } from 'src/utils/datetime'
import { getReminders } from 'src/utils/reminders'
import { getAttendanceByEvent, getRecentActivities } from 'src/services/summaryService'

const jemaatStore = useJemaatStore()
const sessionStore = useSessionStore()
const eventStore = useEventStore()

const loading = ref(true)
const stats = ref({
  total: 0,
  active: 0,
  nonActive: 0,
  keluarga: 0,
  wilayah: 0,
  newThisMonth: 0,
  incomplete: 0
})

const isViewer = computed(() => sessionStore.currentUser?.roleCode === 'viewer')

const statCards = computed(() => [
  {
    title: 'Total Jemaat',
    value: String(stats.value.total),
    trend: `Aktif: ${stats.value.active} | Nonaktif: ${stats.value.nonActive}`,
    trendIcon: 'people',
    trendClass: 'text-positive',
    icon: 'groups',
    iconBg: 'primary'
  },
  {
    title: 'Keluarga Terdata',
    value: String(stats.value.keluarga),
    trend: `Tersebar di ${stats.value.wilayah} wilayah`,
    trendIcon: 'home',
    trendClass: 'text-positive',
    icon: 'home',
    iconBg: 'deep-purple'
  },
  {
    title: 'Pendaftaran Baru',
    value: String(stats.value.newThisMonth),
    trend: 'Bulan ini (real-time)',
    trendIcon: 'person_add',
    trendClass: 'text-positive',
    icon: 'person_add',
    iconBg: 'teal'
  },
  {
    title: 'Data Belum Lengkap',
    value: String(stats.value.incomplete),
    trend: 'Perlu verifikasi ulang',
    trendIcon: 'priority_high',
    trendClass: 'text-warning',
    icon: 'priority_high',
    iconBg: 'orange'
  }
])

const newestMembers = computed(() => {
  return jemaatStore.listJemaat.slice(0, 4).map(m => ({
    name: m.fullName || m.name || '',
    area: m.area || '',
    status: m.status || '',
    photo: m.photo || ''
  }))
})

const activityStyles = {
  jemaat: { label: 'Jemaat', icon: 'person', color: 'primary' },
  keluarga: { label: 'Keluarga', icon: 'home', color: 'indigo' },
  wilayah: { label: 'Wilayah', icon: 'map', color: 'teal' },
  event: { label: 'Sesi ibadah', icon: 'event', color: 'deep-purple' },
  presensi: { label: 'Presensi', icon: 'how_to_reg', color: 'positive' }
}
const actionLabels = { created: 'ditambahkan', updated: 'diperbarui', deleted: 'dihapus', recorded: 'dicatat' }

const recentActivities = ref([])

const activities = computed(() =>
  recentActivities.value.map((row) => {
    const style = activityStyles[row.type]
    return {
      key: `${row.type}-${row.id}`,
      title: `${style.label} ${actionLabels[row.action]}`,
      detail: row.type === 'presensi' ? `${row.name}: ${row.total} hadir` : row.name,
      time: formatDbDateTime(row.time),
      icon: style.icon,
      color: style.color
    }
  })
)

const formatEventDate = (tanggal) =>
  new Date(`${tanggal}T00:00:00`).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  })

const attendanceByEvent = ref({})

const sortKey = (e) => `${e.tanggal} ${e.jamMulai || ''}`

// Sesi mendatang lebih dulu, sisa tempat diisi sesi selesai terbaru.
const schedules = computed(() => {
  const today = toLocalDate()
  const upcoming = eventStore.listEvents
    .filter((e) => e.tanggal >= today && ['draft', 'active'].includes(e.status))
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
  const finished = eventStore.listEvents
    .filter((e) => e.status === 'finished')
    .sort((a, b) => sortKey(b).localeCompare(sortKey(a)))

  return [...upcoming, ...finished].slice(0, 5).map((e) => {
    const jam = [e.jamMulai, e.jamSelesai].filter(Boolean).join(' - ')
    return {
      id: e.id,
      title: e.namaEvent,
      detail: [e.status === 'finished' && 'Selesai', jam && `Pukul ${jam}`, e.lokasi].filter(Boolean).join(', '),
      time: formatEventDate(e.tanggal),
      // Sesi draft belum punya presensi.
      attendance: e.status === 'draft' ? null : attendanceByEvent.value[e.id]
    }
  })
})

const reminderStyles = {
  birthday: { label: 'Ulang tahun', icon: 'cake', color: 'pink' },
  wedding: { label: 'Pernikahan', icon: 'favorite', color: 'deep-purple' }
}

const reminders = computed(() =>
  getReminders(jemaatStore.listJemaat).map((r) => {
    const style = reminderStyles[r.type]
    const date = r.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    return {
      key: r.key,
      icon: style.icon,
      color: style.color,
      title: r.names.join(' & '),
      detail: `${style.label} ke-${r.years}, ${date}`,
      when: r.daysLeft === 0 ? 'Hari ini' : r.daysLeft === 1 ? 'Besok' : `${r.daysLeft} hari lagi`
    }
  })
)

const fetchStats = async () => {
  loading.value = true
  try {
    stats.value = await jemaatStore.loadDashboardStats()
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  if (!sessionStore.loaded) {
    await sessionStore.bootstrapCurrentUser()
  }

  await jemaatStore.loadJemaat()
  await eventStore.loadEvents()
  attendanceByEvent.value = await getAttendanceByEvent()
  recentActivities.value = await getRecentActivities()
  await fetchStats()
})
</script>

<style lang="scss" scoped>
.page-header {
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
  padding-bottom: 16px;
}
.stat-card {
  transition: transform 0.2s, box-shadow 0.2s;
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(0,0,0,0.08);
  }
}
</style>
