// Database menyimpan waktu dalam UTC (CURRENT_TIMESTAMP: "YYYY-MM-DD HH:MM:SS").
// Fungsi di sini mengubahnya ke waktu lokal komputer untuk ditampilkan.

const pad = (n) => String(n).padStart(2, '0')

const parseDbTimestamp = (value) => new Date(`${value.replace(' ', 'T')}Z`)

export const toLocalDate = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

const toLocalTime = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`

export const formatDbTime = (value) => (value ? toLocalTime(parseDbTimestamp(value)) : '-')

export const formatDbDateTime = (value) => {
  if (!value) return ''
  const date = parseDbTimestamp(value)
  return `${toLocalDate(date)} ${toLocalTime(date)}`
}
