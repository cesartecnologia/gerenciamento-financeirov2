export function toInputDate(value) {
  if (!value) return ''
  if (typeof value === 'string') return value.slice(0, 10)
  if (value?.seconds) return new Date(value.seconds * 1000).toISOString().slice(0, 10)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

export function toDateObject(value) {
  const input = toInputDate(value)
  if (!input) return null
  const [year, month, day] = input.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDateBR(value) {
  const date = toDateObject(value)
  if (!date) return '-'
  return date.toLocaleDateString('pt-BR')
}

export function sortByDateAsc(list = []) {
  return [...list].sort((a, b) => {
    const da = toDateObject(a.date)?.getTime() ?? 0
    const db = toDateObject(b.date)?.getTime() ?? 0
    return da - db
  })
}
