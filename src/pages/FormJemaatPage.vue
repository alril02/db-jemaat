<template>
  <q-page class="q-pa-md">
    <div class="row items-center no-wrap q-mb-md">
      <q-btn flat round icon="arrow_back" aria-label="Kembali" @click="goBack" />
      <div class="q-ml-sm">
        <div class="text-h5 text-weight-bold text-grey-9">{{ isEdit ? 'Edit Data Jemaat' : 'Tambah Data Jemaat' }}</div>
        <div class="text-caption text-grey-6">
          {{ isEdit ? 'Perbarui data jemaat yang dipilih' : 'Lengkapi data dasar sebelum menyimpan' }}
        </div>
      </div>
    </div>

    <div class="row justify-center">
      <q-card flat bordered class="col-12 col-xl-9" style="border-radius: 12px;">
        <q-card-section>
          <q-form ref="formRef" class="q-gutter-md q-pa-md" @submit.prevent="onSubmit">
            <div class="row q-col-gutter-md">
              <div class="col-12 row items-center no-wrap">
                <MemberAvatar :photo="form.photo" size="80px" class="q-mr-md" />
                <q-file
                  v-model="photoFile"
                  label="Foto Profil (opsional)"
                  accept="image/*"
                  outlined
                  class="col"
                  @update:model-value="onPhotoSelected"
                >
                  <template #prepend>
                    <q-icon name="photo_camera" />
                  </template>
                </q-file>
                <q-btn
                  v-if="form.photo"
                  flat
                  round
                  icon="delete"
                  color="negative"
                  class="q-ml-sm"
                  aria-label="Hapus foto"
                  @click="removePhoto"
                />
              </div>
              <div class="col-12 col-md-6">
                <q-input
                  v-model="form.fullName"
                  label="Nama Lengkap"
                  outlined
                  :rules="[requiredRule]"
                />
              </div>
              <div class="col-12 col-md-3">
                <q-select
                  v-model="form.gender"
                  :options="genderOptions"
                  label="Jenis Kelamin"
                  outlined
                  emit-value
                  map-options
                  :rules="[requiredRule]"
                />
              </div>
              <div class="col-12 col-md-3">
                <q-input v-model="form.birthPlace" label="Tempat Lahir" outlined />
              </div>
              <div class="col-12 col-md-3">
                <q-input
                  v-model="form.birthDate"
                  label="Tanggal Lahir"
                  outlined
                  mask="####-##-##"
                  placeholder="YYYY-MM-DD"
                  :rules="[requiredRule, dateRule]"
                >
                  <template #append>
                    <q-icon name="event" class="cursor-pointer">
                      <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                        <q-date v-model="form.birthDate" mask="YYYY-MM-DD" />
                      </q-popup-proxy>
                    </q-icon>
                  </template>
                </q-input>
              </div>
              <div class="col-12 col-md-3">
                <q-input
                  v-model="form.phone"
                  label="No. HP"
                  outlined
                  mask="#############"
                  :rules="[requiredRule, phoneRule]"
                />
              </div>
              <div class="col-12 col-md-6">
                <q-input
                  v-model="form.email"
                  label="Email (opsional)"
                  outlined
                  type="email"
                  :rules="[emailRule]"
                />
              </div>
              <div class="col-12 col-md-6">
                <q-select
                  v-model="form.area"
                  :options="areaOptions"
                  label="Wilayah"
                  outlined
                  emit-value
                  map-options
                  :rules="[requiredRule]"
                  :loading="wilayahStore.loading"
                />
              </div>
              <div class="col-12 col-md-6">
                <q-select
                  :model-value="form.family"
                  :options="familyOptions"
                  label="Nama Keluarga"
                  outlined
                  use-input
                  fill-input
                  hide-selected
                  hide-dropdown-icon
                  input-debounce="0"
                  @filter="filterFamilies"
                  @input-value="val => (form.family = val)"
                  @update:model-value="onFamilySelected"
                />
              </div>
              <div class="col-12 col-md-4">
                <q-select
                  v-model="form.status"
                  :options="statusOptions"
                  label="Status Jemaat"
                  outlined
                  emit-value
                  map-options
                  :rules="[requiredRule]"
                />
              </div>
              <div class="col-12 col-md-4">
                <q-select
                  v-model="form.membership"
                  :options="membershipOptions"
                  label="Keanggotaan"
                  outlined
                  emit-value
                  map-options
                />
              </div>
              <div class="col-12 col-md-4">
                <q-input
                  v-model="form.baptismDate"
                  label="Tanggal Baptis (opsional)"
                  outlined
                  mask="####-##-##"
                  placeholder="YYYY-MM-DD"
                  :rules="[optDateRule]"
                >
                  <template #append>
                    <q-icon name="event" class="cursor-pointer">
                      <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                        <q-date v-model="form.baptismDate" mask="YYYY-MM-DD" />
                      </q-popup-proxy>
                    </q-icon>
                  </template>
                </q-input>
              </div>
              <div class="col-12 col-md-4">
                <q-input
                  v-model="form.weddingDate"
                  label="Tanggal Pernikahan (opsional)"
                  outlined
                  mask="####-##-##"
                  placeholder="YYYY-MM-DD"
                  :rules="[optDateRule]"
                >
                  <template #append>
                    <q-icon name="event" class="cursor-pointer">
                      <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                        <q-date v-model="form.weddingDate" mask="YYYY-MM-DD" />
                      </q-popup-proxy>
                    </q-icon>
                  </template>
                </q-input>
              </div>
              <div class="col-12">
                <q-input
                  v-model="form.address"
                  label="Alamat Lengkap"
                  outlined
                  type="textarea"
                  autogrow
                />
              </div>
              <div class="col-12 col-md-6">
                <q-input
                  v-model="form.notes"
                  label="Catatan Pelayanan"
                  outlined
                  type="textarea"
                  autogrow
                />
              </div>
              <div class="col-12 col-md-6">
                <q-input v-model="form.emergencyContact" label="Kontak Darurat" outlined />
              </div>
            </div>
          </q-form>
        </q-card-section>
        <q-separator />

        <q-card-actions align="between" class="q-pa-md">
          <div class="text-caption text-grey-6">* Data wajib diisi sesuai KTP</div>
          <div class="row q-gutter-sm">
            <q-btn outline color="primary" label="Reset" @click="resetForm" />
            <q-btn
              color="primary"
              unelevated
              :label="isEdit ? 'Simpan Perubahan' : 'Simpan Data'"
              :loading="submitting"
              :disable="loading"
              @click="onSubmit"
            />
          </div>
        </q-card-actions>
      </q-card>
    </div>
  </q-page>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSessionStore } from 'src/stores/session'
import { useJemaatStore } from 'src/stores/jemaat'
import { useWilayahStore } from 'src/stores/wilayah'
import { useQuasar } from 'quasar'
import MemberAvatar from 'components/MemberAvatar.vue'
import { resizePhoto } from 'src/utils/photo'
import { getAllKeluarga } from 'src/services/keluargaService'

const jemaatStore = useJemaatStore()
const wilayahStore = useWilayahStore()
const $q = useQuasar()

const route = useRoute()
const router = useRouter()
const sessionStore = useSessionStore()

const memberId = Number(route.params.id) || null
const isEdit = memberId !== null
const loading = ref(true)

// Kembali ke halaman asal; ke daftar jemaat bila tidak ada riwayat.
const goBack = () => {
  if (window.history.state?.back) router.back()
  else router.replace('/data-jemaat')
}

const submitting = ref(false)
const formRef = ref(null)
const photoFile = ref(null)

const form = ref({
  fullName: '',
  gender: null,
  birthPlace: '',
  birthDate: '',
  phone: '',
  email: '',
  area: null,
  family: '',
  status: null,
  membership: 'Anggota',
  baptismDate: '',
  weddingDate: '',
  address: '',
  notes: '',
  emergencyContact: '',
  photo: ''
})

const genderOptions = [
  { label: 'Laki-laki', value: 'L' },
  { label: 'Perempuan', value: 'P' }
]

const statusOptions = [
  { label: 'Aktif', value: 'Aktif' },
  { label: 'Pindah', value: 'Pindah' },
  { label: 'Nonaktif', value: 'Nonaktif' }
]

const membershipOptions = [
  { label: 'Anggota', value: 'Anggota' },
  { label: 'Simpatisan', value: 'Simpatisan' },
  { label: 'Tamu', value: 'Tamu' }
]

const areaOptions = computed(() => {
  return wilayahStore.listWilayah.map((w) => ({
    label: w.nama,
    value: w.nama
  }))
})

// Autocomplete nama keluarga
const families = ref([])
const familyOptions = ref([])

const filterFamilies = (input, update) => {
  update(() => {
    const keyword = input.trim().toLowerCase()
    familyOptions.value = families.value
      .map((f) => f.namaKeluarga)
      .filter((name) => name.toLowerCase().includes(keyword))
  })
}

const onFamilySelected = (name) => {
  form.value.family = name || ''
  // Saat edit, data jemaat yang sudah ada tidak ditimpa.
  if (isEdit || !name) return

  // listJemaat terurut dari yang terbaru diinput.
  const relative = jemaatStore.listJemaat.find((m) => m.family === name)
  const family = families.value.find((f) => f.namaKeluarga === name)
  const address = relative?.address || family?.alamat
  const area = relative?.area || family?.namaWilayah
  if (area) form.value.area = area
  if (address) form.value.address = address
  if (relative?.status) form.value.status = relative.status
  if (relative?.membership) form.value.membership = relative.membership
}

// Rules
const requiredRule = (val) => !!val || 'Wajib diisi'
const phoneRule = (val) => !val || /^[0-9]{10,14}$/.test(val) || 'Nomor HP harus berupa 10-14 digit angka'
const emailRule = (val) => !val || /.+@.+\..+/.test(val) || 'Format email tidak valid'
const dateRule = (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val) || 'Format tanggal tidak valid (YYYY-MM-DD)'
const optDateRule = (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val) || 'Format tanggal tidak valid (YYYY-MM-DD)'

const fillForm = (member) => {
  form.value = {
    fullName: member.fullName || member.name || '',
    gender: member.gender || null,
    birthPlace: member.birthPlace || '',
    birthDate: member.birthDate || '',
    phone: member.phone || '',
    email: member.email || '',
    area: member.area || null,
    family: member.family || '',
    status: member.status || null,
    membership: member.membership || 'Anggota',
    baptismDate: member.baptismDate || '',
    weddingDate: member.weddingDate || '',
    address: member.address || '',
    notes: member.notes || '',
    emergencyContact: member.emergencyContact || '',
    photo: member.photo || ''
  }
}

function resetForm() {
  form.value = {
    fullName: '',
    gender: null,
    birthPlace: '',
    birthDate: '',
    phone: '',
    email: '',
    area: null,
    family: '',
    status: null,
    membership: 'Anggota',
    baptismDate: '',
    weddingDate: '',
    address: '',
    notes: '',
    emergencyContact: '',
    photo: ''
  }
  photoFile.value = null
  formRef.value?.resetValidation()
}

const onPhotoSelected = async (file) => {
  if (!file) return
  try {
    form.value.photo = await resizePhoto(file)
  } catch {
    photoFile.value = null
    $q.notify({
      type: 'negative',
      message: 'Foto tidak dapat dibaca. Gunakan file gambar JPG atau PNG.',
      position: 'top'
    })
  }
}

function removePhoto() {
  form.value.photo = ''
  photoFile.value = null
}

const onSubmit = async () => {
  const isValid = await formRef.value?.validate()
  if (!isValid) return

  // Check Duplicate Detection
  const isDuplicate = jemaatStore.listJemaat.some(m =>
    m.fullName.toLowerCase().trim() === form.value.fullName.toLowerCase().trim() &&
    m.phone.trim() === form.value.phone.trim() &&
    m.id !== memberId
  )

  if (isDuplicate) {
    $q.notify({
      type: 'warning',
      message: 'Deteksi Duplikat: Jemaat dengan nama dan No. HP yang sama sudah terdaftar!',
      position: 'top',
      actions: [{ label: 'Tutup', color: 'white' }]
    })
    return
  }

  submitting.value = true
  try {
    const payload = {
      name: form.value.fullName,
      fullName: form.value.fullName,
      gender: form.value.gender,
      birthPlace: form.value.birthPlace,
      birthDate: form.value.birthDate,
      phone: form.value.phone,
      email: form.value.email,
      area: form.value.area,
      family: form.value.family,
      status: form.value.status,
      membership: form.value.membership,
      baptismDate: form.value.baptismDate,
      weddingDate: form.value.weddingDate,
      address: form.value.address,
      notes: form.value.notes,
      emergencyContact: form.value.emergencyContact,
      photo: form.value.photo
    }

    if (isEdit) {
      await jemaatStore.updateJemaat(memberId, payload)
      $q.notify({
        type: 'positive',
        message: 'Data jemaat berhasil diperbarui!',
        position: 'top'
      })
    } else {
      await jemaatStore.createJemaat(payload)
      $q.notify({
        type: 'positive',
        message: 'Jemaat baru berhasil ditambahkan!',
        position: 'top'
      })
    }

    goBack()
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: `Gagal menyimpan data: ${error.message || error}`,
      position: 'top'
    })
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  if (sessionStore.currentUser?.roleCode === 'viewer') {
    router.replace('/data-jemaat')
    return
  }

  try {
    wilayahStore.loadWilayah()
    // Daftar jemaat dipakai untuk deteksi duplikat.
    await jemaatStore.loadJemaat()
    families.value = await getAllKeluarga()
    if (isEdit) {
      const member = await jemaatStore.getJemaatDetail(memberId)
      if (!member) throw new Error('Data jemaat tidak ditemukan')
      fillForm(member)
    }
    loading.value = false
  } catch (error) {
    $q.notify({ type: 'negative', message: error.message || String(error), position: 'top' })
    goBack()
  }
})
</script>
