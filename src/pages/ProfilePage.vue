<template>
  <q-page class="q-pa-md">
    <div class="q-mb-md">
      <div class="text-h5 text-weight-bold text-grey-9">Profil Admin</div>
      <div class="text-caption text-grey-6">Atur data diri dan keamanan akun yang sedang login</div>
    </div>

    <div class="row q-col-gutter-md">
      <div class="col-12 col-md-7">
        <q-card flat bordered style="border-radius: 12px;">
          <q-card-section class="text-subtitle1 text-weight-bold">Data Diri</q-card-section>
          <q-separator />
          <q-card-section>
            <q-form class="q-gutter-md" @submit.prevent="saveProfile">
              <div class="row items-center no-wrap">
                <MemberAvatar :photo="profile.photo" name="Foto profil" size="80px" class="q-mr-md" />
                <q-file
                  v-model="photoFile"
                  label="Foto Profil (opsional)"
                  accept="image/*"
                  outlined
                  dense
                  class="col"
                  @update:model-value="onPhotoSelected"
                />
                <q-btn
                  v-if="profile.photo"
                  flat
                  round
                  icon="delete"
                  color="negative"
                  class="q-ml-sm"
                  aria-label="Hapus foto"
                  @click="removePhoto"
                />
              </div>
              <q-input
                v-model="profile.fullName"
                label="Nama Lengkap"
                outlined
                dense
                :rules="[val => !!val?.trim() || 'Wajib diisi']"
              />
              <q-input :model-value="sessionStore.currentUser?.username" label="Username" outlined dense disable />
              <q-input
                v-model="profile.email"
                label="Email (opsional)"
                type="email"
                outlined
                dense
                :rules="[val => !val || /.+@.+\..+/.test(val) || 'Format email tidak valid']"
              />
              <q-input v-model="profile.phone" label="No. HP (opsional)" mask="#############" outlined dense />
              <q-btn type="submit" color="primary" unelevated label="Simpan Profil" :loading="savingProfile" />
            </q-form>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-5">
        <q-card flat bordered style="border-radius: 12px;">
          <q-card-section>
            <div class="text-subtitle1 text-weight-bold">Keamanan</div>
            <div class="text-caption text-grey-6">Isi hanya yang ingin diganti</div>
          </q-card-section>
          <q-separator />
          <q-card-section>
            <q-form ref="securityForm" class="q-gutter-md" @submit.prevent="saveCredentials">
              <q-input
                v-model="security.currentPin"
                label="PIN Saat Ini"
                type="password"
                mask="######"
                outlined
                dense
                :rules="[val => val?.length === 6 || 'Masukkan 6 digit PIN saat ini']"
              />
              <q-input
                v-model="security.pin"
                label="PIN Baru"
                type="password"
                mask="######"
                outlined
                dense
                :rules="[val => !val || val.length === 6 || 'PIN harus 6 digit angka']"
              />
              <q-input
                v-model="security.confirmPin"
                label="Konfirmasi PIN Baru"
                type="password"
                mask="######"
                outlined
                dense
                :rules="[val => (val || '') === (security.pin || '') || 'Konfirmasi PIN tidak cocok']"
              />
              <q-input
                v-model="security.password"
                label="Password Baru"
                type="password"
                outlined
                dense
                :rules="[val => !val || val.length >= 6 || 'Minimal 6 karakter']"
              />
              <q-input
                v-model="security.confirmPassword"
                label="Konfirmasi Password Baru"
                type="password"
                outlined
                dense
                :rules="[val => (val || '') === (security.password || '') || 'Konfirmasi password tidak cocok']"
              />
              <q-btn type="submit" color="primary" unelevated label="Ganti PIN / Password" :loading="savingSecurity" />
            </q-form>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import MemberAvatar from 'components/MemberAvatar.vue'
import { useSessionStore } from 'stores/session'
import { resizePhoto } from 'src/utils/photo'

const $q = useQuasar()
const sessionStore = useSessionStore()

const profile = ref({ fullName: '', email: '', phone: '', photo: '' })
const photoFile = ref(null)
const savingProfile = ref(false)

const emptySecurity = () => ({ currentPin: '', pin: '', confirmPin: '', password: '', confirmPassword: '' })
const security = ref(emptySecurity())
const securityForm = ref(null)
const savingSecurity = ref(false)

const notify = (type, message) => $q.notify({ type, message, position: 'top' })

watch(
  () => sessionStore.currentUser?.id,
  () => {
    const user = sessionStore.currentUser
    if (!user) return
    profile.value = { fullName: user.fullName, email: user.email, phone: user.phone, photo: user.photo }
  },
  { immediate: true }
)

const onPhotoSelected = async (file) => {
  if (!file) return
  try {
    profile.value.photo = await resizePhoto(file)
  } catch {
    photoFile.value = null
    notify('negative', 'Foto tidak dapat dibaca. Gunakan file gambar JPG atau PNG.')
  }
}

const removePhoto = () => {
  profile.value.photo = ''
  photoFile.value = null
}

const saveProfile = async () => {
  savingProfile.value = true
  try {
    await sessionStore.saveProfile(profile.value)
    notify('positive', 'Profil berhasil disimpan')
  } catch (error) {
    notify('negative', `Gagal menyimpan profil: ${error.message || error}`)
  } finally {
    savingProfile.value = false
  }
}

const saveCredentials = async () => {
  const { currentPin, pin, password } = security.value
  if (!pin && !password) {
    notify('warning', 'Isi PIN baru atau password baru')
    return
  }

  savingSecurity.value = true
  try {
    const saved = await sessionStore.updateSecurity({ currentPin, pin, password })
    if (!saved) {
      notify('negative', 'PIN saat ini salah')
      return
    }
    security.value = emptySecurity()
    await nextTick()
    securityForm.value?.resetValidation()
    notify('positive', 'Keamanan akun berhasil diperbarui')
  } catch (error) {
    notify('negative', `Gagal memperbarui: ${error.message || error}`)
  } finally {
    savingSecurity.value = false
  }
}
</script>
