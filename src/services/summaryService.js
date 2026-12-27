import { ensureDatabaseReady, getDatabase } from 'src/services/sqliteService'
import { toLocalDate } from 'src/utils/datetime'

const queryMany = async (sql, params = []) => {
  await ensureDatabaseReady()
  const db = await getDatabase()
  const result = await db.query(sql, params)
  return result?.values ?? []
}

const changesOf = (table, type, nameColumn) => `
  SELECT '${type}' AS type, id, ${nameColumn} AS name, 0 AS total,
    COALESCE(deleted_at, updated_at) AS time,
    CASE
      WHEN deleted_at IS NOT NULL THEN 'deleted'
      WHEN updated_at > created_at THEN 'updated'
      ELSE 'created'
    END AS action
  FROM ${table}
`

// Perubahan terakhir tiap data; presensi digabung per sesi ibadah.
export const getRecentActivities = async (limit = 5) => {
  return queryMany(
    `
      ${changesOf('jemaat', 'jemaat', 'nama_lengkap')}
      UNION ALL ${changesOf('keluarga', 'keluarga', 'nama_keluarga')}
      UNION ALL ${changesOf('wilayah', 'wilayah', 'nama')}
      UNION ALL ${changesOf('event_ibadah', 'event', 'nama_event')}
      UNION ALL
      SELECT 'presensi' AS type, e.id, e.nama_event AS name, COUNT(p.id) AS total,
        MAX(p.updated_at) AS time, 'recorded' AS action
      FROM presensi_ibadah p
      JOIN event_ibadah e ON e.id = p.event_ibadah_id
      WHERE p.deleted_at IS NULL AND e.deleted_at IS NULL
      GROUP BY e.id
      ORDER BY time DESC, id DESC
      LIMIT ?;
    `,
    [limit],
  )
}

// Persentase jemaat aktif yang hadir, dirata-rata dari sesi Senin-Minggu pekan ini.
// Mengembalikan null bila belum ada sesi yang berjalan/selesai.
export const getWeeklyAttendance = async (today = new Date()) => {
  const monday = new Date(today)
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const [row] = await queryMany(
    `
      SELECT
        COUNT(DISTINCT e.id) AS sessions,
        COUNT(j.id) AS present,
        (SELECT COUNT(1) FROM jemaat WHERE deleted_at IS NULL AND status_jemaat = 'Aktif') AS members
      FROM event_ibadah e
      LEFT JOIN presensi_ibadah p
        ON p.event_ibadah_id = e.id AND p.deleted_at IS NULL AND p.status_presensi = 'hadir'
      LEFT JOIN jemaat j
        ON j.id = p.jemaat_id AND j.deleted_at IS NULL AND j.status_jemaat = 'Aktif'
      WHERE e.deleted_at IS NULL AND e.status IN ('active', 'finished')
        AND e.tanggal BETWEEN ? AND ?;
    `,
    [toLocalDate(monday), toLocalDate(sunday)],
  )

  if (!row?.sessions || !row.members) return null
  return Math.round((row.present / (row.sessions * row.members)) * 100)
}

// Persentase jemaat aktif yang hadir per sesi: { [eventId]: { present, members, rate } }
export const getAttendanceByEvent = async () => {
  const rows = await queryMany(
    `
      SELECT
        e.id,
        COUNT(j.id) AS present,
        (SELECT COUNT(1) FROM jemaat WHERE deleted_at IS NULL AND status_jemaat = 'Aktif') AS members
      FROM event_ibadah e
      LEFT JOIN presensi_ibadah p
        ON p.event_ibadah_id = e.id AND p.deleted_at IS NULL AND p.status_presensi = 'hadir'
      LEFT JOIN jemaat j
        ON j.id = p.jemaat_id AND j.deleted_at IS NULL AND j.status_jemaat = 'Aktif'
      WHERE e.deleted_at IS NULL
      GROUP BY e.id;
    `,
  )

  return Object.fromEntries(
    rows.map((row) => [
      row.id,
      {
        present: row.present,
        members: row.members,
        rate: row.members ? Math.round((row.present / row.members) * 100) : 0,
      },
    ]),
  )
}
