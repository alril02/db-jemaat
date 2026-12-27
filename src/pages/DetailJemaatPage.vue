<template>
  <q-page class="q-pa-md">
    <div class="row items-center justify-between q-col-gutter-sm q-mb-md">
      <div class="row items-center no-wrap">
        <q-btn flat round icon="arrow_back" aria-label="Kembali" to="/data-jemaat" />
        <div class="q-ml-sm">
          <div class="text-h5 text-weight-bold text-grey-9">Detail Jemaat</div>
          <div class="text-caption text-grey-6">Informasi lengkap jemaat</div>
        </div>
      </div>
      <div v-if="!isViewer && member" class="row q-gutter-sm">
        <q-btn outline color="negative" icon="delete" label="Hapus" @click="confirmDelete" />
        <q-btn unelevated color="primary" icon="edit" label="Edit Data" @click="onEdit" />
      </div>
    </div>

    <q-card flat bordered style="border-radius: 12px;">
      <q-card-section v-if="loading" class="flex flex-center q-pa-xl">
        <q-spinner color="primary" size="40px" />
      </q-card-section>

      <q-card-section v-else-if="!member" class="text-center q-py-xl text-grey-6">
        Data jemaat tidak ditemukan.
      </q-card-section>

      <q-card-section v-else>
        <div class="row q-col-gutter-lg">
          <div class="col-12 col-md-4">
            <q-card flat bordered class="q-pa-md bg-grey-1 text-center" style="border-radius: 8px;">
              <div class="column items-center">
                <MemberAvatar size="100px" class="q-mb-md shadow-1" :photo="member.photo" />
                <div class="text-subtitle1 text-weight-bold text-grey-9">{{ member.name }}</div>
                <div class="text-caption text-grey-6 q-mt-xs">{{ member.family || 'Belum ada keluarga' }}</div>
                
                <q-chip class="q-mt-md text-weight-medium" :color="statusColor(member.status)" text-color="white" size="sm">
                  {{ member.status }}
                </q-chip>
                <q-chip color="primary" outline size="sm" class="q-mt-xs">
                  {{ member.membership }}
                </q-chip>
              </div>
            </q-card>
          </div>

          <div class="col-12 col-md-8">
            <q-list bordered separator class="rounded-borders" style="border-radius: 8px;">
              <q-item>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Wilayah</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9">{{ member.area }}</q-item-label>
                </q-item-section>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Jenis Kelamin</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9">
                    {{ member.gender === 'L' ? 'Laki-laki' : member.gender === 'P' ? 'Perempuan' : member.gender }}
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Tempat/Tanggal Lahir</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9">{{ member.birthPlace || '-' }}, {{ member.birthDate }}</q-item-label>
                </q-item-section>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Tanggal Baptisan</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9">{{ member.baptismDate || '-' }}</q-item-label>
                </q-item-section>
              </q-item>
              <q-item>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Telepon</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9">{{ member.phone }}</q-item-label>
                </q-item-section>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Email</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9 text-lowercase">{{ member.email || '-' }}</q-item-label>
                </q-item-section>
              </q-item>
              <q-item>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Tanggal Pernikahan</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9">{{ member.weddingDate || '-' }}</q-item-label>
                </q-item-section>
              </q-item>
              <q-item>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Alamat</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9">{{ member.address || '-' }}</q-item-label>
                </q-item-section>
              </q-item>
              <q-item>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Catatan Pelayanan</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9">{{ member.notes || '-' }}</q-item-label>
                </q-item-section>
              </q-item>
              <q-item>
                <q-item-section>
                  <q-item-label caption class="text-grey-6">Kontak Darurat</q-item-label>
                  <q-item-label class="text-weight-medium text-grey-9">{{ member.emergencyContact || '-' }}</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>

            <q-card flat bordered class="q-mt-md" style="border-radius: 8px;">
              <q-card-section>
                <div class="text-subtitle2 text-weight-bold text-grey-8">Kehadiran Ibadah Minggu</div>
                <div class="text-caption text-grey-6 q-mt-xs">{{ member.attendanceNote }}</div>
                <q-linear-progress
                  :value="member.attendanceRate / 100"
                  color="primary"
                  track-color="grey-3"
                  rounded
                  class="q-mt-sm"
                />
                <div class="text-caption text-grey-6 q-mt-xs">{{ Math.round(member.attendanceRate) }}% kehadiran</div>
              </q-card-section>
            </q-card>
          </div>
        </div>
      </q-card-section>

    </q-card>
  </q-page>
</template>

<script setup>
import MemberAvatar from 'components/MemberAvatar.vue'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useJemaatStore } from 'src/stores/jemaat'
import { useSessionStore } from 'src/stores/session'
import { useQuasar } from 'quasar'

const jemaatStore = useJemaatStore()
const sessionStore = useSessionStore()
const $q = useQuasar()

const route = useRoute()
const router = useRouter()

const member = ref(null)
const loading = ref(true)

const loadMember = async () => {
  try {
    member.value = await jemaatStore.getJemaatDetail(Number(route.params.id))
  } catch (error) {
    member.value = null
    $q.notify({
      type: 'negative',
      message: `Gagal memuat data jemaat: ${error.message || error}`,
      position: 'top'
    })
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, (id) => id && loadMember(), { immediate: true })

const isViewer = computed(() => sessionStore.currentUser?.roleCode === 'viewer')

const statusColor = (status) => {
  if (status === 'Aktif') return 'positive'
  if (status === 'Pindah') return 'warning'
  return 'negative'
}

const onEdit = () => {
  router.push(`/data-jemaat/${member.value.id}/edit`)
}

const confirmDelete = () => {
  $q.dialog({
    title: 'Konfirmasi Hapus',
    message: `Apakah Anda yakin ingin menghapus data jemaat "${member.value.name}" secara permanen dari daftar aktif?`,
    cancel: {
      label: 'Batal',
      flat: true
    },
    ok: {
      label: 'Hapus',
      color: 'negative',
      unelevated: true
    },
    persistent: true
  }).onOk(async () => {
    try {
      await jemaatStore.softDeleteJemaat(member.value.id)
      $q.notify({
        type: 'positive',
        message: `Data jemaat ${member.value.name} berhasil dihapus.`,
        position: 'top'
      })
      router.push('/data-jemaat')
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: `Gagal menghapus jemaat: ${error.message || error}`,
        position: 'top'
      })
    }
  })
}
</script>
