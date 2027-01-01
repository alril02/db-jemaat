<template>
  <q-page class="q-pa-md">
    <div class="row items-center no-wrap q-mb-md">
      <q-btn flat round icon="arrow_back" aria-label="Kembali" @click="$router.back()" />
      <div class="q-ml-sm">
        <div class="text-h5 text-weight-bold text-grey-9">
          {{ family?.namaKeluarga || 'Detail Keluarga' }}
        </div>
        <div class="text-caption text-grey-6">Anggota, kehadiran, dan data keluarga</div>
      </div>
    </div>

    <div v-if="loading" class="flex flex-center q-pa-xl">
      <q-spinner color="primary" size="40px" />
    </div>

    <q-card v-else-if="!family" flat bordered class="text-center q-py-xl text-grey-6">
      Data keluarga tidak ditemukan.
    </q-card>

    <template v-else>
      <div class="row q-col-gutter-md">
        <div v-for="stat in stats" :key="stat.label" class="col-6 col-md-3">
          <q-card flat bordered class="full-height" style="border-radius: 12px;">
            <q-card-section>
              <div class="text-caption text-grey-6">{{ stat.label }}</div>
              <div class="text-h5 text-weight-bold text-grey-9">{{ stat.value }}</div>
              <div class="text-caption text-grey-6">{{ stat.note }}</div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div class="row q-col-gutter-md q-mt-none">
        <div class="col-12 col-md-8">
          <q-card flat bordered style="border-radius: 12px;">
            <q-card-section class="text-subtitle2 text-weight-bold text-grey-8">
              Anggota Keluarga
            </q-card-section>
            <q-separator />
            <q-list v-if="members.length" separator>
              <q-item v-for="member in members" :key="member.id" clickable :to="`/data-jemaat/${member.id}`">
                <q-item-section avatar>
                  <MemberAvatar size="44px" :photo="member.photo" />
                </q-item-section>
                <q-item-section>
                  <q-item-label class="text-weight-medium">
                    {{ member.name }}
                    <q-badge v-if="member.name === family.kepalaKeluarga" outline color="primary" class="q-ml-xs">
                      Kepala Keluarga
                    </q-badge>
                  </q-item-label>
                  <q-item-label caption>
                    {{ memberCaption(member) }}
                  </q-item-label>
                  <template v-if="sessions.length">
                    <q-linear-progress
                      :value="memberRate(member) / 100"
                      color="primary"
                      track-color="grey-3"
                      rounded
                      class="q-mt-xs"
                    />
                    <q-item-label caption>
                      {{ memberRate(member) }}% kehadiran ({{ presentByMember[member.id] || 0 }} dari
                      {{ sessions.length }} sesi)
                    </q-item-label>
                  </template>
                </q-item-section>
                <q-item-section side>
                  <q-chip :color="statusColor(member.status)" text-color="white" size="sm">
                    {{ member.status }}
                  </q-chip>
                </q-item-section>
              </q-item>
            </q-list>
            <q-card-section v-else class="text-grey-6">Belum ada anggota keluarga.</q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-4">
          <q-card flat bordered style="border-radius: 12px;">
            <q-card-section class="text-subtitle2 text-weight-bold text-grey-8">
              Data Keluarga
            </q-card-section>
            <q-separator />
            <q-list separator>
              <q-item v-for="info in details" :key="info.label">
                <q-item-section>
                  <q-item-label caption>{{ info.label }}</q-item-label>
                  <q-item-label>{{ info.value || '-' }}</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card>

          <q-card flat bordered class="q-mt-md" style="border-radius: 12px;">
            <q-card-section class="text-subtitle2 text-weight-bold text-grey-8">
              Sesi Ibadah Terakhir
            </q-card-section>
            <q-separator />
            <q-list v-if="sessions.length" separator>
              <q-item v-for="session in sessions.slice(0, 5)" :key="session.id">
                <q-item-section>
                  <q-item-label>{{ session.name }}</q-item-label>
                  <q-item-label caption>{{ session.date }}</q-item-label>
                </q-item-section>
                <q-item-section side>{{ session.present }}/{{ activeMembers.length }} hadir</q-item-section>
              </q-item>
            </q-list>
            <q-card-section v-else class="text-grey-6">Belum ada sesi ibadah.</q-card-section>
          </q-card>
        </div>
      </div>
    </template>
  </q-page>
</template>

<script setup>
import MemberAvatar from 'components/MemberAvatar.vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import { getKeluargaAttendance, getKeluargaById } from 'src/services/keluargaService'
import { getJemaatByKeluarga } from 'src/services/jemaatService'

const route = useRoute()
const $q = useQuasar()

const family = ref(null)
const members = ref([])
const sessions = ref([])
const presentByMember = ref({})
const loading = ref(true)

const load = async (id) => {
  loading.value = true
  try {
    family.value = await getKeluargaById(id)
    members.value = family.value ? await getJemaatByKeluarga(id) : []
    const attendance = await getKeluargaAttendance(id)
    sessions.value = attendance.sessions
    presentByMember.value = attendance.presentByMember
  } catch (error) {
    family.value = null
    $q.notify({ type: 'negative', message: `Gagal memuat data keluarga: ${error.message || error}` })
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, (id) => id && load(Number(id)), { immediate: true })

const activeMembers = computed(() => members.value.filter((m) => m.status === 'Aktif'))

const percent = (value, total) => (total ? Math.round((value / total) * 100) : 0)

const memberRate = (member) => percent(presentByMember.value[member.id] || 0, sessions.value.length)

const stats = computed(() => {
  const possible = sessions.value.length * activeMembers.value.length
  const present = sessions.value.reduce((total, s) => total + s.present, 0)
  const count = (test) => members.value.filter(test).length

  return [
    {
      label: 'Kehadiran Keluarga',
      value: possible ? `${percent(present, possible)}%` : '-',
      note: possible ? `Anggota aktif, ${sessions.value.length} sesi` : 'Belum ada data',
    },
    {
      label: 'Jumlah Anggota',
      value: members.value.length,
      note: `${activeMembers.value.length} aktif`,
    },
    {
      label: 'Laki-laki / Perempuan',
      value: `${count((m) => m.gender === 'L')} / ${count((m) => m.gender === 'P')}`,
      note: 'Berdasarkan data jemaat',
    },
    {
      label: 'Sudah Baptis',
      value: count((m) => m.baptismDate),
      note: `dari ${members.value.length} anggota`,
    },
  ]
})

const details = computed(() => [
  { label: 'Kepala Keluarga', value: family.value.kepalaKeluarga },
  { label: 'Wilayah', value: family.value.namaWilayah },
  { label: 'No. HP Keluarga', value: family.value.noHpKeluarga },
  { label: 'Alamat', value: family.value.alamat },
  { label: 'Catatan', value: family.value.catatan },
])

const memberCaption = (member) => {
  const gender = { L: 'Laki-laki', P: 'Perempuan' }[member.gender]
  return [gender, member.birthDate, member.phone, member.membership].filter(Boolean).join(' • ')
}

const statusColor = (status) => {
  if (status === 'Aktif') return 'positive'
  if (status === 'Pindah') return 'warning'
  return 'negative'
}
</script>
