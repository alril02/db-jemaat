const DAY = 24 * 60 * 60 * 1000

// Jatuh tempo berikutnya (hari ini atau sesudahnya) dari tanggal tahunan "YYYY-MM-DD".
const nextOccurrence = (value, today) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '')
  if (!match) return null

  const [, year, month, day] = match.map(Number)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  // 29 Februari di tahun biasa otomatis jatuh pada 1 Maret.
  let date = new Date(start.getFullYear(), month - 1, day)
  if (date < start) date = new Date(start.getFullYear() + 1, month - 1, day)

  const years = date.getFullYear() - year
  if (years < 1) return null

  return { date, years, daysLeft: Math.round((date - start) / DAY) }
}

// Ulang tahun dan ulang tahun pernikahan jemaat aktif dalam `days` hari ke depan.
export const getReminders = (members, today = new Date(), days = 30) => {
  const reminders = new Map()

  const add = (type, member, value, key) => {
    const next = nextOccurrence(value, today)
    if (!next || next.daysLeft > days) return

    const existing = reminders.get(key)
    if (existing) existing.names.push(member.fullName)
    else reminders.set(key, { key, type, names: [member.fullName], ...next })
  }

  for (const member of members) {
    if (member.status !== 'Aktif') continue
    add('birthday', member, member.birthDate, `birthday-${member.id}`)
    // Suami istri (keluarga dan tanggal sama) digabung menjadi satu pengingat.
    add('wedding', member, member.weddingDate, `wedding-${member.keluargaId}-${member.weddingDate}`)
  }

  return [...reminders.values()].sort((a, b) => a.daysLeft - b.daysLeft)
}
