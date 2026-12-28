export const H = 3600000,
  D = 24 * H
const zone = 'Europe/Helsinki'
const iso = new Intl.DateTimeFormat('sv-SE', {
  timeZone: zone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
export const date = (t) => iso.format(t).slice(0, 10)
export const clock = (t) => iso.format(t).slice(-5)
export const stamp = (t) => date(t).split('-').reverse().join('.') + ' klo ' + clock(t)
export const shift = (day, by) => new Date(Date.parse(day) + by * D).toISOString().slice(0, 10)
export const weekday = (day) => ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'][new Date(day).getUTCDay()]
export const month = (day) =>
  new Date(day).toLocaleString('fi-FI', { month: 'long', year: 'numeric', timeZone: 'UTC' })
// Enumerate instants, not wall-clock hours. Finnish spring days have 23, autumn days 25.
const cache = new Map()
export function hours(day) {
  if (!cache.has(day)) {
    const start = Date.parse(day) - 3 * H
    const times = Array.from({ length: 26 }, (_, i) => start + i * H).filter((t) => date(t) === day)
    cache.set(day, times)
  }
  return cache.get(day)
}
export const hourLabel = (t) =>
  clock(t) + (clock(t) === clock(t + H) ? ' (kesä)' : clock(t) === clock(t - H) ? ' (talvi)' : '')
export const at = (day, h) => hours(day).find((t) => clock(t) === h)
export function period(day, view) {
  if (view === 0) return hours(day).map((t) => [t, t + H])
  let start = view === 1 ? day : day.slice(0, 8) + '01'
  const cells = []
  for (let i = 0; i < (view === 1 ? 7 : 31); i++) {
    const d = shift(start, i)
    if (view === 2 && d.slice(0, 7) !== start.slice(0, 7)) break
    cells.push([hours(d)[0], hours(shift(d, 1))[0]])
  }
  return cells
}
export const extras = [
  { bit: 1, title: '10 muuttolaatikkoa', rate: 5 },
  { bit: 2, title: 'Nokkakärryt', rate: 10 },
]

export function breakdown(v, h, gear) {
  const days = h > 0 ? Math.ceil(h / 24) : 0
  const base = h === 12 ? v.half : h > 0 && h % 24 === 0 ? v.day * days : null
  const items = extras.filter(({ bit }) => gear & bit).map(item => ({
    ...item, amount: days * item.rate,
  }))
  const total = base ? items.reduce((sum, item) => sum + item.amount, base) : null
  return { base, days, items, total }
}

export function quote(v, h, gear) {
  return breakdown(v, h, gear).total
}
