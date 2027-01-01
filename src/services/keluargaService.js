import { ensureDatabaseReady, getDatabase } from 'src/services/sqliteService'

const mapKeluargaRow = (row) => ({
  id: row.id,
  uuid: row.uuid,
  wilayahId: row.wilayah_id,
  namaWilayah: row.nama_wilayah,
  namaKeluarga: row.nama_keluarga,
  kepalaKeluarga: row.kepala_keluarga,
  alamat: row.alamat,
  noHpKeluarga: row.no_hp_keluarga,
  catatan: row.catatan,
  totalAnggota: row.total_anggota ?? 0,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  syncStatus: row.sync_status,
  lastSyncedAt: row.last_synced_at,
})

export const getAllKeluarga = async () => {
  await ensureDatabaseReady()
  const db = await getDatabase()
  const result = await db.query(
    `
      SELECT k.*, w.nama AS nama_wilayah, COUNT(j.id) AS total_anggota
      FROM keluarga k
      JOIN wilayah w ON w.id = k.wilayah_id
      LEFT JOIN jemaat j ON j.keluarga_id = k.id AND j.deleted_at IS NULL
      WHERE k.deleted_at IS NULL
      GROUP BY k.id
      ORDER BY k.nama_keluarga ASC;
    `
  )
  return (result?.values ?? []).map(mapKeluargaRow)
}

export const getKeluargaById = async (id) => {
  await ensureDatabaseReady()
  const db = await getDatabase()
  const result = await db.query(
    `
      SELECT k.*, w.nama AS nama_wilayah, (
        SELECT COUNT(1) FROM jemaat WHERE keluarga_id = k.id AND deleted_at IS NULL
      ) AS total_anggota
      FROM keluarga k
      JOIN wilayah w ON w.id = k.wilayah_id
      WHERE k.id = ? AND k.deleted_at IS NULL
      LIMIT 1;
    `,
    [id]
  )
  const row = result?.values?.[0]
  return row ? mapKeluargaRow(row) : null
}

export const getKeluargaByWilayah = async (wilayahId) => {
  await ensureDatabaseReady()
  const db = await getDatabase()
  const result = await db.query(
    `
      SELECT k.*, w.nama AS nama_wilayah, COUNT(j.id) AS total_anggota
      FROM keluarga k
      JOIN wilayah w ON w.id = k.wilayah_id
      LEFT JOIN jemaat j ON j.keluarga_id = k.id AND j.deleted_at IS NULL
      WHERE k.wilayah_id = ? AND k.deleted_at IS NULL
      GROUP BY k.id
      ORDER BY k.nama_keluarga ASC;
    `,
    [wilayahId]
  )
  return (result?.values ?? []).map(mapKeluargaRow)
}

// Kehadiran dihitung dari sesi yang sedang berjalan atau sudah selesai.
export const getKeluargaAttendance = async (keluargaId) => {
  await ensureDatabaseReady()
  const db = await getDatabase()

  // present hanya menghitung anggota berstatus Aktif.
  const sessions = await db.query(
    `
      SELECT e.id, e.nama_event, e.tanggal, COUNT(j.id) AS present
      FROM event_ibadah e
      LEFT JOIN presensi_ibadah p
        ON p.event_ibadah_id = e.id AND p.deleted_at IS NULL AND p.status_presensi = 'hadir'
      LEFT JOIN jemaat j
        ON j.id = p.jemaat_id AND j.keluarga_id = ? AND j.deleted_at IS NULL AND j.status_jemaat = 'Aktif'
      WHERE e.deleted_at IS NULL AND e.status IN ('active', 'finished')
      GROUP BY e.id
      ORDER BY e.tanggal DESC, e.id DESC;
    `,
    [keluargaId],
  )

  const members = await db.query(
    `
      SELECT p.jemaat_id, COUNT(1) AS present
      FROM presensi_ibadah p
      JOIN event_ibadah e ON e.id = p.event_ibadah_id
      JOIN jemaat j ON j.id = p.jemaat_id
      WHERE j.keluarga_id = ? AND p.deleted_at IS NULL AND p.status_presensi = 'hadir'
        AND e.deleted_at IS NULL AND e.status IN ('active', 'finished')
      GROUP BY p.jemaat_id;
    `,
    [keluargaId],
  )

  return {
    sessions: (sessions?.values ?? []).map((row) => ({
      id: row.id,
      name: row.nama_event,
      date: row.tanggal,
      present: row.present,
    })),
    presentByMember: Object.fromEntries(
      (members?.values ?? []).map((row) => [row.jemaat_id, row.present]),
    ),
  }
}

export const createKeluarga = async (payload) => {
  await ensureDatabaseReady()
  const db = await getDatabase()
  const uuid = payload.uuid || `keluarga-${Date.now()}-${Math.random().toString(16).slice(2)}`
  const result = await db.run(
    `
      INSERT INTO keluarga (uuid, wilayah_id, nama_keluarga, kepala_keluarga, alamat, no_hp_keluarga, catatan, sync_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending');
    `,
    [
      uuid,
      payload.wilayahId || payload.wilayah_id,
      payload.namaKeluarga || payload.nama_keluarga || '',
      payload.kepalaKeluarga || payload.kepala_keluarga || null,
      payload.alamat || null,
      payload.noHpKeluarga || payload.no_hp_keluarga || null,
      payload.catatan || null
    ]
  )
  return getKeluargaById(result?.changes?.lastId)
}

export const updateKeluarga = async (id, payload) => {
  await ensureDatabaseReady()
  const db = await getDatabase()
  await db.run(
    `
      UPDATE keluarga
      SET wilayah_id = ?,
          nama_keluarga = ?,
          kepala_keluarga = ?,
          alamat = ?,
          no_hp_keluarga = ?,
          catatan = ?,
          updated_at = CURRENT_TIMESTAMP,
          sync_status = 'pending_update'
      WHERE id = ? AND deleted_at IS NULL;
    `,
    [
      payload.wilayahId || payload.wilayah_id,
      payload.namaKeluarga || payload.nama_keluarga || '',
      payload.kepalaKeluarga || payload.kepala_keluarga || null,
      payload.alamat || null,
      payload.noHpKeluarga || payload.no_hp_keluarga || null,
      payload.catatan || null,
      id
    ]
  )
  return getKeluargaById(id)
}

export const softDeleteKeluarga = async (id) => {
  await ensureDatabaseReady()
  const db = await getDatabase()

  // Verify no active jemaat are in this family
  const jemaatCount = await db.query(
    'SELECT COUNT(1) AS count FROM jemaat WHERE keluarga_id = ? AND deleted_at IS NULL;',
    [id]
  )

  if ((jemaatCount?.values?.[0]?.count ?? 0) > 0) {
    throw new Error('Keluarga tidak dapat dihapus karena masih memiliki anggota Jemaat aktif.')
  }

  await db.run(
    `
      UPDATE keluarga
      SET deleted_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP,
          sync_status = 'pending_delete'
      WHERE id = ? AND deleted_at IS NULL;
    `,
    [id]
  )
  return true
}
