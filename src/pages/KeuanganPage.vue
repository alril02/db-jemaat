<template>
  <q-page class="q-pa-md">
    <div class="row items-center justify-between q-col-gutter-sm q-mb-md">
      <div>
        <div class="text-h5 text-weight-bold text-grey-9">Keuangan</div>
        <div class="text-caption text-grey-6">Persembahan dan kas gereja</div>
      </div>
      <q-btn v-if="!isViewer" color="primary" unelevated icon="add" label="Tambah Transaksi" @click="openForm()" />
    </div>

    <div class="row q-col-gutter-md q-mb-md">
      <div v-for="card in cards" :key="card.title" class="col-12 col-sm-4">
        <q-card flat bordered style="border-radius: 12px;">
          <q-card-section>
            <div class="text-caption text-grey-6">{{ card.title }}</div>
            <div class="text-h6 text-weight-bold" :class="card.class">{{ rupiah(card.value) }}</div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <q-table
      flat
      bordered
      :rows="rows"
      :columns="columns"
      row-key="id"
      :loading="loading"
      :pagination="{ rowsPerPage: 20 }"
      no-data-label="Belum ada transaksi pada periode ini"
    >
      <template #top>
        <q-input v-model="month" type="month" label="Bulan" outlined dense stack-label />
        <q-btn flat color="primary" label="Semua Bulan" class="q-ml-sm" @click="month = ''" />
      </template>

      <template #body-cell-jumlah="props">
        <q-td :props="props" :class="props.row.jenis === 'masuk' ? 'text-positive' : 'text-negative'">
          {{ props.row.jenis === 'masuk' ? '+' : '-' }} {{ rupiah(props.row.jumlah) }}
        </q-td>
      </template>

      <template #body-cell-aksi="props">
        <q-td :props="props">
          <q-btn flat round dense icon="edit" color="primary" aria-label="Ubah" @click="openForm(props.row)" />
          <q-btn flat round dense icon="delete" color="negative" aria-label="Hapus" @click="confirmDelete(props.row)" />
        </q-td>
      </template>
    </q-table>

    <q-dialog v-model="dialog" persistent>
      <q-card style="width: 420px; max-width: 95vw; border-radius: 12px;">
        <q-card-section class="text-h6 text-weight-bold">
          {{ form.id ? 'Ubah Transaksi' : 'Tambah Transaksi' }}
        </q-card-section>
        <q-form @submit.prevent="save">
          <q-card-section class="q-gutter-sm">
            <q-btn-toggle
              v-model="form.jenis"
              spread
              unelevated
              toggle-color="primary"
              :options="[{ label: 'Pemasukan', value: 'masuk' }, { label: 'Pengeluaran', value: 'keluar' }]"
              @update:model-value="form.kategori = null"
            />
            <q-input v-model="form.tanggal" type="date" label="Tanggal" outlined dense stack-label :rules="[required]" />
            <q-select v-model="form.kategori" :options="categories[form.jenis]" label="Kategori" outlined dense :rules="[required]" />
            <q-input
              v-model="form.jumlah"
              label="Jumlah"
              prefix="Rp"
              mask="###.###.###.###"
              reverse-fill-mask
              unmasked-value
              outlined
              dense
              :rules="[val => Number(val) > 0 || 'Jumlah harus lebih dari 0']"
            />
            <q-input v-model="form.keterangan" label="Keterangan (opsional)" outlined dense autogrow />
          </q-card-section>
          <q-card-actions align="right" class="q-pa-md">
            <q-btn v-close-popup flat label="Batal" />
            <q-btn type="submit" color="primary" unelevated label="Simpan" :loading="saving" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useSessionStore } from 'stores/session'
import { deleteTransaction, getBalance, getTransactions, saveTransaction } from 'src/services/financeService'
import { toLocalDate } from 'src/utils/datetime'

const $q = useQuasar()
const sessionStore = useSessionStore()
const isViewer = computed(() => sessionStore.currentUser?.roleCode === 'viewer')

const categories = {
  masuk: ['Persembahan Ibadah', 'Perpuluhan', 'Persembahan Syukur', 'Donasi', 'Lainnya'],
  keluar: ['Operasional', 'Pelayanan', 'Diakonia', 'Pembangunan', 'Honor', 'Lainnya']
}

const month = ref(toLocalDate().slice(0, 7))
const rows = ref([])
const balance = ref(0)
const loading = ref(false)

const formatter = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
const rupiah = (value) => formatter.format(value)

const total = (jenis) => rows.value.filter((r) => r.jenis === jenis).reduce((sum, r) => sum + r.jumlah, 0)
const cards = computed(() => {
  const period = month.value ? 'bulan terpilih' : 'semua bulan'
  return [
    { title: 'Saldo Kas (seluruh waktu)', value: balance.value, class: 'text-primary' },
    { title: `Pemasukan ${period}`, value: total('masuk'), class: 'text-positive' },
    { title: `Pengeluaran ${period}`, value: total('keluar'), class: 'text-negative' }
  ]
})

const columns = computed(() => [
  { name: 'tanggal', label: 'Tanggal', field: 'tanggal', align: 'left', sortable: true },
  { name: 'kategori', label: 'Kategori', field: 'kategori', align: 'left', sortable: true },
  { name: 'keterangan', label: 'Keterangan', field: 'keterangan', align: 'left' },
  { name: 'jumlah', label: 'Jumlah', field: 'jumlah', align: 'right', sortable: true },
  ...(isViewer.value ? [] : [{ name: 'aksi', label: 'Aksi', field: 'id', align: 'right' }])
])

const notify = (type, message) => $q.notify({ type, message, position: 'top' })

const load = async () => {
  loading.value = true
  try {
    rows.value = await getTransactions(month.value)
    balance.value = await getBalance()
  } catch (error) {
    notify('negative', `Gagal memuat data keuangan: ${error.message || error}`)
  } finally {
    loading.value = false
  }
}
watch(month, load, { immediate: true })

const dialog = ref(false)
const saving = ref(false)
const form = ref({})
const required = (val) => !!val || 'Wajib diisi'

const openForm = (row) => {
  form.value = row
    ? { ...row, jumlah: String(row.jumlah) }
    : { tanggal: toLocalDate(), jenis: 'masuk', kategori: null, jumlah: '', keterangan: '' }
  dialog.value = true
}

const save = async () => {
  saving.value = true
  try {
    await saveTransaction(form.value, sessionStore.currentUser?.id)
    dialog.value = false
    notify('positive', 'Transaksi tersimpan')
    await load()
  } catch (error) {
    notify('negative', `Gagal menyimpan: ${error.message || error}`)
  } finally {
    saving.value = false
  }
}

const confirmDelete = (row) => {
  $q.dialog({
    title: 'Hapus Transaksi',
    message: `Hapus ${row.kategori} ${rupiah(row.jumlah)} tanggal ${row.tanggal}?`,
    cancel: { label: 'Batal', flat: true },
    ok: { label: 'Hapus', color: 'negative', unelevated: true }
  }).onOk(async () => {
    try {
      await deleteTransaction(row.id)
      await load()
    } catch (error) {
      notify('negative', `Gagal menghapus: ${error.message || error}`)
    }
  })
}
</script>
