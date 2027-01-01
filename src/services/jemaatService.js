import { formatDbDateTime } from 'src/utils/datetime'
import { ensureDatabaseReady, getDatabase } from 'src/services/sqliteService'
import { cleanPhoto } from 'src/utils/photo'


const mapJemaatRow = (row) => ({
  id: row.id,
  uuid: row.uuid,
  name: row.nama_lengkap,
  fullName: row.nama_lengkap,
  gender: row.jenis_kelamin,
  birthPlace: row.tempat_lahir,
  birthDate: row.tanggal_lahir,
  phone: row.no_hp,
  email: row.email,
  area: row.area,
  wilayahId: row.wilayah_id,
  family: row.family,
  keluargaId: row.keluarga_id,
  status: row.status_jemaat,
  statusJemaat: row.status_jemaat,
  membership: row.status_keanggotaan,
  birthDateRaw: row.tanggal_lahir,
  baptismDate: row.tanggal_baptis,
  weddingDate: row.tanggal_nikah || '',
  address: row.alamat,
  notes: row.catatan,
  emergencyContact: row.kontak_darurat,
  photo: cleanPhoto(row.foto),
  attendanceRate: row.attendance_rate ?? 0,
  attendanceNote: formatDbDateTime(row.attendance_note),
})

const queryOne = async (sql, params = []) => {
  const db = await getDatabase()
  const result = await db.query(sql, params)
  return result?.values?.[0] ?? null
}

const queryMany = async (sql, params = []) => {
  const db = await getDatabase()
  const result = await db.query(sql, params)
  return result?.values ?? []
}

const run = async (sql, params = []) => {
  const db = await getDatabase()
  return db.run(sql, params)
}

const ensureWilayah = async (payload = {}) => {
  if (payload.wilayah_id) {
    return payload.wilayah_id
  }

  const wilayahName = String(payload.area || payload.wilayah || 'Wilayah Umum').trim()

  // Cocokkan berdasarkan nama: kode wilayah bisa diisi manual di menu Wilayah.
  const existing = await queryOne(
    'SELECT id FROM wilayah WHERE LOWER(TRIM(nama)) = LOWER(?) AND deleted_at IS NULL ORDER BY id LIMIT 1;',
    [wilayahName],
  )
  if (existing?.id) {
    return existing.id
  }

  const baseCode = (payload.wilayah_kode || wilayahName)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 10) || 'WIL'

  // Kode harus unik, termasuk terhadap wilayah yang sudah dihapus.
  let wilayahCode = baseCode
  for (let i = 2; await queryOne('SELECT id FROM wilayah WHERE kode = ?;', [wilayahCode]); i++) {
    wilayahCode = `${baseCode}_${i}`
  }

  const result = await run(
    'INSERT INTO wilayah (uuid, nama, kode, penanggung_jawab, catatan) VALUES (?, ?, ?, ?, ?);',
    [
      payload.wilayah_uuid || `wilayah-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      wilayahName,
      wilayahCode,
      payload.penanggung_jawab || null,
      payload.catatan_wilayah || null,
    ],
  )
  return result?.changes?.lastId ?? null
}

const ensureKeluarga = async (payload = {}, wilayahId) => {
  if (payload.keluarga_id) {
    return payload.keluarga_id
  }

  const familyName = String(payload.family || payload.namaKeluarga || 'Keluarga Baru').trim()

  const existing = await queryOne(
    'SELECT id FROM keluarga WHERE LOWER(TRIM(nama_keluarga)) = LOWER(?) AND deleted_at IS NULL ORDER BY id LIMIT 1;',
    [familyName],
  )
  if (existing?.id) {
    return existing.id
  }

  const result = await run(
    'INSERT INTO keluarga (uuid, wilayah_id, nama_keluarga, kepala_keluarga, alamat, no_hp_keluarga, catatan) VALUES (?, ?, ?, ?, ?, ?, ?);',
    [
      payload.keluarga_uuid || `keluarga-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      wilayahId,
      familyName,
      payload.kepala_keluarga || payload.fullName || payload.name || null,
      payload.address || null,
      payload.no_hp || payload.phone || null,
      payload.notes || null,
    ],
  )
  return result?.changes?.lastId ?? null
}

const buildSelectClause = () => `
  SELECT
    j.id,
    j.uuid,
    j.nama_lengkap,
    j.jenis_kelamin,
    j.tempat_lahir,
    j.tanggal_lahir,
    j.no_hp,
    j.email,
    w.id AS wilayah_id,
    w.nama AS area,
    k.id AS keluarga_id,
    k.nama_keluarga AS family,
    j.status_jemaat,
    j.status_keanggotaan,
    j.tanggal_baptis,
    j.tanggal_nikah,
    j.alamat,
    j.catatan,
    j.kontak_darurat,
    j.foto,
    -- Jumlah hadir dibagi semua sesi yang sedang berjalan atau sudah selesai.
    COALESCE(ROUND(
      100.0 * COUNT(CASE WHEN p.status_presensi = 'hadir' THEN e.id END) /
      NULLIF((SELECT COUNT(1) FROM event_ibadah WHERE deleted_at IS NULL AND status IN ('active', 'finished')), 0)
    ), 0) AS attendance_rate,
    COALESCE(MAX(p.waktu_presensi), '') AS attendance_note
  FROM jemaat j
  JOIN keluarga k ON k.id = j.keluarga_id
  JOIN wilayah w ON w.id = j.wilayah_id
  LEFT JOIN presensi_ibadah p ON p.jemaat_id = j.id AND p.deleted_at IS NULL
  LEFT JOIN event_ibadah e
    ON e.id = p.event_ibadah_id AND e.deleted_at IS NULL AND e.status IN ('active', 'finished')
`

export const getAllJemaat = async () => {
  await ensureDatabaseReady()
  const rows = await queryMany(
    `${buildSelectClause()}
     WHERE j.deleted_at IS NULL
     GROUP BY j.id
     ORDER BY j.id DESC;`,
  )
  return rows.map(mapJemaatRow)
}

export const getJemaatById = async (id) => {
  await ensureDatabaseReady()
  const row = await queryOne(
    `${buildSelectClause()}
     WHERE j.id = ? AND j.deleted_at IS NULL
     GROUP BY j.id
     LIMIT 1;`,
    [id],
  )
  return row ? mapJemaatRow(row) : null
}

export const getJemaatByWilayah = async (wilayahId) => {
  await ensureDatabaseReady()
  const rows = await queryMany(
    `${buildSelectClause()}
     WHERE j.wilayah_id = ? AND j.deleted_at IS NULL
     GROUP BY j.id
     ORDER BY j.nama_lengkap ASC;`,
    [wilayahId],
  )
  return rows.map(mapJemaatRow)
}

export const getJemaatByKeluarga = async (keluargaId) => {
  await ensureDatabaseReady()
  const rows = await queryMany(
    `${buildSelectClause()}
     WHERE j.keluarga_id = ? AND j.deleted_at IS NULL
     GROUP BY j.id
     ORDER BY j.tanggal_lahir = '', j.tanggal_lahir ASC, j.nama_lengkap ASC;`,
    [keluargaId],
  )
  return rows.map(mapJemaatRow)
}

export const searchJemaat = async (keyword) => {
  const normalized = `%${String(keyword || '').trim()}%`
  await ensureDatabaseReady()
  const rows = await queryMany(
    `${buildSelectClause()}
     WHERE j.deleted_at IS NULL AND (
       j.nama_lengkap LIKE ? OR
       k.nama_keluarga LIKE ? OR
       w.nama LIKE ? OR
       j.no_hp LIKE ?
     )
     GROUP BY j.id
     ORDER BY j.nama_lengkap ASC;`,
    [normalized, normalized, normalized, normalized],
  )
  return rows.map(mapJemaatRow)
}

export const createJemaat = async (payload) => {
  await ensureDatabaseReady()
  const wilayahId = await ensureWilayah(payload)
  const keluargaId = await ensureKeluarga(payload, wilayahId)
  const db = await getDatabase()
  const uuid = payload.uuid || `jemaat-${Date.now()}-${Math.random().toString(16).slice(2)}`

  const result = await db.run(
    `
      INSERT INTO jemaat (
        uuid, keluarga_id, wilayah_id, nama_lengkap, jenis_kelamin, tempat_lahir,
        tanggal_lahir, no_hp, email, alamat, status_jemaat, status_keanggotaan,
        tanggal_baptis, kontak_darurat, foto, catatan, tanggal_nikah, sync_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending');
    `,
    [
      uuid,
      keluargaId,
      wilayahId,
      payload.name || payload.fullName || '',
      payload.gender || '',
      payload.birthPlace || '',
      payload.birthDate || '',
      payload.phone || '',
      payload.email || '',
      payload.address || '',
      payload.status || 'Aktif',
      payload.membership || 'Anggota',
      payload.baptismDate || '',
      payload.emergencyContact || '',
      payload.photo || '',
      payload.notes || '',
      payload.weddingDate || '',
    ],
  )

  return getJemaatById(result?.changes?.lastId)
}

export const updateJemaat = async (id, payload) => {
  await ensureDatabaseReady()
  const db = await getDatabase()
  const current = await getJemaatById(id)
  if (!current) {
    throw new Error('Jemaat not found')
  }

  const areaChanged = Boolean(payload.area) && payload.area !== current.area
  const wilayahId =
    payload.wilayah_id || (!areaChanged && current.wilayahId) || (await ensureWilayah(payload))
  const familyChanged = Boolean(payload.family?.trim()) && payload.family.trim() !== current.family
  const keluargaId =
    payload.keluarga_id || (!familyChanged && current.keluargaId) || (await ensureKeluarga(payload, wilayahId))

  await db.run(
    `
      UPDATE jemaat
      SET
        keluarga_id = ?,
        wilayah_id = ?,
        nama_lengkap = ?,
        jenis_kelamin = ?,
        tempat_lahir = ?,
        tanggal_lahir = ?,
        no_hp = ?,
        email = ?,
        alamat = ?,
        status_jemaat = ?,
        status_keanggotaan = ?,
        tanggal_baptis = ?,
        kontak_darurat = ?,
        foto = ?,
        catatan = ?,
        tanggal_nikah = ?,
        updated_at = CURRENT_TIMESTAMP,
        sync_status = 'pending_update'
      WHERE id = ? AND deleted_at IS NULL;
    `,
    [
      keluargaId,
      wilayahId,
      payload.name || payload.fullName || current.fullName,
      payload.gender ?? current.gender,
      payload.birthPlace ?? current.birthPlace,
      payload.birthDate ?? current.birthDate,
      payload.phone ?? current.phone,
      payload.email ?? current.email,
      payload.address ?? current.address,
      payload.status ?? current.status,
      payload.membership ?? current.membership,
      payload.baptismDate ?? current.baptismDate,
      payload.emergencyContact ?? current.emergencyContact,
      payload.photo ?? current.photo,
      payload.notes ?? current.notes,
      payload.weddingDate ?? current.weddingDate,
      id,
    ],
  )

  return getJemaatById(id)
}

export const softDeleteJemaat = async (id) => {
  await ensureDatabaseReady()
  await run(
    `
      UPDATE jemaat
      SET deleted_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP,
          sync_status = 'pending_delete'
      WHERE id = ? AND deleted_at IS NULL;
    `,
    [id],
  )
  return true
}

export const insertJemaat = createJemaat

export const getDashboardStats = async () => {
  await ensureDatabaseReady()
  const db = await getDatabase()

  // 1. Total Jemaat
  const totalRes = await db.query("SELECT COUNT(1) AS count FROM jemaat WHERE deleted_at IS NULL;")
  const total = totalRes?.values?.[0]?.count ?? 0

  // 2. Active Jemaat
  const activeRes = await db.query("SELECT COUNT(1) AS count FROM jemaat WHERE deleted_at IS NULL AND status_jemaat = 'Aktif';")
  const active = activeRes?.values?.[0]?.count ?? 0

  // 3. Nonactive Jemaat
  const nonActiveRes = await db.query("SELECT COUNT(1) AS count FROM jemaat WHERE deleted_at IS NULL AND status_jemaat != 'Aktif';")
  const nonActive = nonActiveRes?.values?.[0]?.count ?? 0

  // 4. Total Keluarga
  const keluargaRes = await db.query("SELECT COUNT(1) AS count FROM keluarga WHERE deleted_at IS NULL;")
  const keluarga = keluargaRes?.values?.[0]?.count ?? 0

  // 5. Total Wilayah
  const wilayahRes = await db.query("SELECT COUNT(1) AS count FROM wilayah WHERE deleted_at IS NULL;")
  const wilayah = wilayahRes?.values?.[0]?.count ?? 0

  // 6. Jemaat Baru Bulan Ini
  const newThisMonthRes = await db.query(
    "SELECT COUNT(1) AS count FROM jemaat WHERE deleted_at IS NULL AND strftime('%Y-%m', created_at, 'localtime') = strftime('%Y-%m', 'now', 'localtime');"
  )
  const newThisMonth = newThisMonthRes?.values?.[0]?.count ?? 0

  // 7. Data Belum Lengkap (Missing No HP, Alamat, Tanggal Lahir)
  const incompleteRes = await db.query(
    `SELECT COUNT(1) AS count FROM jemaat 
     WHERE deleted_at IS NULL AND (
       no_hp IS NULL OR no_hp = '' OR 
       alamat IS NULL OR alamat = '' OR 
       tanggal_lahir IS NULL OR tanggal_lahir = ''
     );`
  )
  const incomplete = incompleteRes?.values?.[0]?.count ?? 0

  return {
    total,
    active,
    nonActive,
    keluarga,
    wilayah,
    newThisMonth,
    incomplete
  }
}
