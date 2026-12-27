import { ensureDatabaseReady, getDatabase } from 'src/services/sqliteService'

const query = async (sql, params = []) => {
  await ensureDatabaseReady()
  const db = await getDatabase()
  const result = await db.query(sql, params)
  return result?.values ?? []
}

const run = async (sql, params = []) => {
  await ensureDatabaseReady()
  const db = await getDatabase()
  return db.run(sql, params)
}

// month: "YYYY-MM"; kosong berarti semua bulan.
export const getTransactions = async (month = '') => {
  return query(
    `
      SELECT id, tanggal, jenis, kategori, jumlah, keterangan
      FROM keuangan
      WHERE deleted_at IS NULL AND (? = '' OR substr(tanggal, 1, 7) = ?)
      ORDER BY tanggal DESC, id DESC;
    `,
    [month, month],
  )
}

export const getBalance = async () => {
  const [row] = await query(`
    SELECT COALESCE(SUM(CASE WHEN jenis = 'masuk' THEN jumlah ELSE -jumlah END), 0) AS saldo
    FROM keuangan
    WHERE deleted_at IS NULL;
  `)
  return row?.saldo ?? 0
}

export const saveTransaction = async (data, userId) => {
  const jumlah = Number(data.jumlah)
  if (!Number.isSafeInteger(jumlah) || jumlah <= 0) {
    throw new Error('Jumlah harus lebih dari 0')
  }
  const values = [data.tanggal, data.jenis, data.kategori, jumlah, data.keterangan || '']

  if (data.id) {
    await run(
      `
        UPDATE keuangan
        SET tanggal = ?, jenis = ?, kategori = ?, jumlah = ?, keterangan = ?,
            updated_at = CURRENT_TIMESTAMP, sync_status = 'pending_update'
        WHERE id = ? AND deleted_at IS NULL;
      `,
      [...values, data.id],
    )
    return
  }

  await run(
    `
      INSERT INTO keuangan (uuid, tanggal, jenis, kategori, jumlah, keterangan, created_by_user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?);
    `,
    [`keuangan-${Date.now()}-${Math.random().toString(16).slice(2)}`, ...values, userId ?? null],
  )
}

export const deleteTransaction = async (id) => {
  await run(
    `
      UPDATE keuangan
      SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP, sync_status = 'pending_delete'
      WHERE id = ?;
    `,
    [id],
  )
}
