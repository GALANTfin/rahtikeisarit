import { icon, $ } from './ui.js'
import { date, stamp, month, period, hours, hourLabel, shift, weekday, H } from './time.js'

// Independent top-layer dialog, so availability refreshes never close a picker.
const picker = document.createElement('dialog')
picker.id = 'picker'
picker.setAttribute('aria-labelledby', 'pickerTitle')
document.body.append(picker)
export function field(key, label, t) {
  const display = stamp(t).slice(0, 10)
  return `<fieldset class="when"><legend>${label}</legend><div class="fields">
 <button id="${key}Date" data-field="${key}" aria-label="${label}päivä ${display}" aria-haspopup="dialog">${icon('calendar')}${display}</button>
 <button id="${key}Time" data-field="${key}" data-clock="1" aria-label="${label}aika ${hourLabel(t)}" aria-haspopup="dialog">${icon('clock')}${hourLabel(t).slice(0, 5)}${hourLabel(t).length > 5 ? '<sup>' + (hourLabel(t).includes('kesä') ? '1' : '2') + '</sup>' : ''}</button></div></fieldset>`
}
export function openPicker(button, state, max, select) {
  const k = button.dataset.field,
    time = !!button.dataset.clock
  const t = state[k],
    current = date(t),
    start = k === 'start'
  const label = (start ? 'Nouto' : 'Palautus') + (time ? 'aika' : 'päivä')
  const min = start ? Date.now() + 1 : state.start + 6 * H
  const limit = start ? max : state.start + 168 * H
  let page = current.slice(0, 8) + '01'
  function draw() {
    const prev = shift(page, -1),
      next = shift(page, 32).slice(0, 8) + '01'
    const days = period(page, 2)
    const offset = (new Date(page).getUTCDay() + 6) % 7
    const body = time
      ? `<p>${stamp(t).slice(0, 10)} · Suomen aika</p>
  <div class="times">${hours(current)
    .map(
      (a) =>
        `<button data-value="${a}" aria-pressed="${t === a}" ${a < min || a > limit ? 'disabled' : ''}>${hourLabel(a)}</button>`,
    )
    .join('')}</div>`
      : `<div class="monthNav"><button class="round" data-month="${prev.slice(0, 8)}01" aria-label="Edellinen kuukausi" ${prev < date(min) ? 'disabled' : ''}>${icon('left')}</button>
  <b aria-live="polite">${month(page)}</b><button class="round" data-month="${next}" aria-label="Seuraava kuukausi" ${next > date(limit) ? 'disabled' : ''}>${icon('arrow')}</button></div>
  <div class="days">${['ma', 'ti', 'ke', 'to', 'pe', 'la', 'su'].map((d) => '<span>' + d + '</span>').join('')}
  ${days.map(([a, b], i) => `<button data-value="${date(a)}" ${i ? '' : 'style="grid-column:' + (offset + 1) + '"'} aria-label="${weekday(date(a))} ${stamp(a).slice(0, 10)}" aria-pressed="${current === date(a)}" ${date(a) === date(Date.now()) ? 'aria-current="date"' : ''} ${b - H < min || a > limit ? 'disabled' : ''}>${i + 1}</button>`).join('')}</div>`
    picker.innerHTML = `<div class="pickerTop"><h2 id="pickerTitle">${label}</h2><button class="round" aria-label="Sulje valitsin">${icon('close')}</button></div>${body}`
  }
  draw()
  picker.showModal()
  picker.querySelector('[aria-pressed=true]:enabled')?.focus({ preventScroll: true })
  picker.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.month) {
      page = b.dataset.month
      draw()
      picker.querySelector('.days button:enabled')?.focus({ preventScroll: true })
      return
    }
    picker.close()
    if (b.dataset.value) select(k, b.dataset.value, time)
    $('#' + button.id)?.focus({ preventScroll: true })
  }
}
