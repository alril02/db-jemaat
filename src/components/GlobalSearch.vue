<template>
  <q-select
    :model-value="null"
    :options="options"
    dense
    outlined
    rounded
    use-input
    hide-dropdown-icon
    input-debounce="200"
    placeholder="Cari jemaat, keluarga, atau wilayah"
    class="app-search"
    @focus="loadData"
    @filter="filterOptions"
    @update:model-value="openResult"
  >
    <template #prepend>
      <q-icon name="search" />
    </template>

    <template #option="scope">
      <q-item v-bind="scope.itemProps">
        <q-item-section avatar>
          <q-icon :name="scope.opt.icon" />
        </q-item-section>
        <q-item-section>
          <q-item-label>{{ scope.opt.label }}</q-item-label>
          <q-item-label caption>{{ scope.opt.caption }}</q-item-label>
        </q-item-section>
      </q-item>
    </template>

    <template #no-option>
      <q-item>
        <q-item-section class="text-grey-6">Tidak ditemukan</q-item-section>
      </q-item>
    </template>
  </q-select>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { getAllJemaat } from 'src/services/jemaatService'
import { getAllKeluarga } from 'src/services/keluargaService'
import { getAllWilayah } from 'src/services/wilayahService'

const LIMIT = 5

const router = useRouter()
const options = ref([])
let dataPromise = null

// Dimuat ulang setiap kolom difokuskan agar hasilnya selalu terbaru.
const loadData = () => {
  dataPromise = Promise.all([getAllJemaat(), getAllKeluarga(), getAllWilayah()])
}

const search = ([jemaat, keluarga, wilayah], keyword) => {
  const matches = (...values) => values.some((v) => String(v || '').toLowerCase().includes(keyword))

  return [
    ...jemaat
      .filter((j) => matches(j.fullName, j.phone))
      .slice(0, LIMIT)
      .map((j) => ({
        label: j.fullName,
        caption: `Jemaat · ${j.area}`,
        icon: 'person',
        to: `/data-jemaat/${j.id}`
      })),
    ...keluarga
      .filter((k) => matches(k.namaKeluarga, k.kepalaKeluarga))
      .slice(0, LIMIT)
      .map((k) => ({
        label: k.namaKeluarga,
        caption: `Keluarga · ${k.totalAnggota} anggota`,
        icon: 'home',
        to: { path: '/keluarga', query: { q: k.namaKeluarga } }
      })),
    ...wilayah
      .filter((w) => matches(w.nama, w.kode))
      .slice(0, LIMIT)
      .map((w) => ({
        label: w.nama,
        caption: `Wilayah · ${w.kode}`,
        icon: 'map',
        to: { path: '/wilayah', query: { q: w.nama } }
      }))
  ]
}

const filterOptions = async (input, update, abort) => {
  const keyword = input.trim().toLowerCase()
  if (!keyword) {
    abort()
    return
  }

  try {
    if (!dataPromise) loadData()
    const data = await dataPromise
    update(
      () => {
        options.value = search(data, keyword)
      },
      // Sorot hasil pertama agar Enter langsung membukanya.
      (select) => {
        select.setOptionIndex(-1)
        select.moveOptionSelection(1, true)
      }
    )
  } catch (error) {
    console.error(error)
    abort()
  }
}

const openResult = (result) => {
  if (!result) return
  document.activeElement?.blur()
  router.push(result.to)
}
</script>
