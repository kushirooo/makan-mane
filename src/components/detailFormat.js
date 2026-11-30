// Dates on the detail screens are calendar dates in Malaysia time, the same zone the open
// status uses. Malaysia is UTC+8 all year, so a fixed offset is exact.
const MYT_OFFSET_MS = 8 * 60 * 60 * 1000

function parse(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (typeof value !== 'string' || value.trim() === '') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** DD/MM/YYYY in Malaysia time for an ISO timestamp or a YYYY-MM-DD date. */
export function formatDate(value) {
  const date = parse(value)
  if (!date) return ''
  const myt = new Date(date.getTime() + MYT_OFFSET_MS)
  const day = String(myt.getUTCDate()).padStart(2, '0')
  const month = String(myt.getUTCMonth() + 1).padStart(2, '0')
  return `${day}/${month}/${myt.getUTCFullYear()}`
}
