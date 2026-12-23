const paths = {
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  sliders:
    'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  edit: 'M14 5l5 5M3 21l5-1 13-13-4-4L4 16z',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  up: 'M5 19 19 5M6 5h13v13',
  left: 'M21 12H3m7-7-7 7 7 7',
  down: 'm6 9 6 6 6-6',
  close: 'M5 5l14 14M5 19 19 5',
  menu: 'M2 7h20M2 16h20',
  phone: 'M6 3H4Q2 3 3 8Q6 19 17 21Q21 22 21 19V16L16 14L14 16Q10 14 8 10L10 8L8 3Z',
  pin: 'M12 22S4 14 4 10A8 8 0 1 1 20 10Q20 14 12 22ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  calendar: 'M3 5H21V21H3ZM7 3v4m10-4v4M3 10H21m-14 4h1m4 0h1m4 0h1m-11 3h1m4 0h1',
  license: 'M2 5h20v14H2ZM14 10h5m-5 4h3m-7-4a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-5 6q3-5 6 0',
  people: 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20q0-6 7-6t7 6M16 5q6 3 0 7m2 3q4 1 4 5',
  weight: 'M3 20 6 8h12l3 12ZM15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  box: 'M2 6 12 1l10 5v12l-10 5-10-5ZM2 6l10 5 10-5M12 11v12M7 4l10 5',
  gear: 'M5 4v16m7-16v16m7-16v8H5',
  fuel: 'M3 21V3h11v18M1 21h15M3 10h11m0 2q3 0 3 3v2a2 2 0 0 0 4 0V8l-4-4',
  compare: 'M3 7h17l-4-4M21 17H4l4 4',
  check: 'm4 12 5 5L20 6',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
  van: 'M2 17V5h13l6 7v5h-2M7 17h8m-8 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-4-12v7h6',
}
export const icon = (n) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`
export const $ = (s) => document.querySelector(s)
export const $$ = (s) => [...document.querySelectorAll(s)]
export const picture = (v, small = false) =>
  `<img width="720" height="540" loading="lazy" src="img/${small ? 't-' : ''}${v.photos[0]}.webp" alt="${v.name} – ${v.model}">`
export const specs = (v, n = 3) =>
  v.specs
    .slice(0, n)
    .map(([key, title, value]) => `<span title="${title}">${icon(key)}${value}</span>`)
    .join('')
export function swipe(el, move) {
  let x, y
  el.ontouchstart = (e) => {
    x = e.touches[0].clientX
    y = e.touches[0].clientY
  }
  el.ontouchend = (e) => {
    const dx = x - e.changedTouches[0].clientX
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(y - e.changedTouches[0].clientY) * 1.5)
      move(Math.sign(dx))
  }
}
export function openDialog(dialog) {
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
