import test from 'node:test'
import assert from 'node:assert'
import { getReminders } from '../../utils/reminders.js'

const member = (id, extra) => ({ id, fullName: `J${id}`, status: 'Aktif', keluargaId: 1, ...extra })
const today = new Date(2026, 11, 27)

test('reminders wrap into next year and merge couples', () => {
  const list = getReminders(
    [
      member(1, { birthDate: '1990-01-05', weddingDate: '2015-12-27' }),
      member(2, { birthDate: '1992-12-26', weddingDate: '2015-12-27' }),
      member(3, { birthDate: '1990-12-28', status: 'Pindah' }),
    ],
    today,
  )

  assert.deepStrictEqual(
    list.map((r) => [r.type, r.names, r.daysLeft, r.years]),
    [
      ['wedding', ['J1', 'J2'], 0, 11],
      ['birthday', ['J1'], 9, 37],
    ],
  )
})
