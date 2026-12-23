import { fleet, groups, vehicle, conditions, price } from './fleet.js'
import { icon, $, $$, picture, specs, swipe, openDialog } from './ui.js'
import {
  H,
  D,
  date,
  clock,
  stamp,
  shift,
  weekday,
  month,
  hours,
  hourLabel,
  at,
  period,
  quote,
} from './time.js'
import { rpc } from './api.js'

const dialog = $('#booking'),
  mobile = matchMedia('(max-width:740px)')
const today = () => date(Date.now())
const horizon = () => Date.now() + 180 * D
const maxDay = () => date(horizon())
const arrow = (n, label) =>
  `<button class="round" data-nav="${n}" aria-label="${label}">${icon(n < 0 ? 'left' : 'arrow')}</button>`
const dates = (t) => `${stamp(t).slice(0, 10)} klo ${hourLabel(t)}`
const option = (val, label, active) => `<option value="${val}" ${active ? 'selected' : ''}>${label}</option>`
let state,
  units,
  timer,
  generation = 0,
  working = false,
  error = '',
  receipt,
  pending,
  expanded = 0
const save = () => (sessionStorage.rkDraft = JSON.stringify({ state, pending, receipt }))
function fresh(id) {
  const start = at(shift(today(), 1), '09:00')
  return {
    id,
    start,
    end: start + (id > 13 ? 24 : 12) * H,
    anchor: today(),
    view: 1,
    gear: 0,
    group: 0,
    only: false,
    step: 1,
  }
}
const duration = () => (state.end - state.start) / H
function available(id, a = state.start, b = state.end) {
  return units?.some((u) => u.product === id && u.blocks.every(([x, y]) => b + u.gap * 60000 <= x || a >= y))
}
function invalid(id = state.id) {
  const h = duration()
  if (state.start <= Date.now() || state.start > horizon())
    return 'Valitse tuleva noutoaika seuraavien 180 päivän ajalta.'
  if (h < 6 || h > 168) return 'Valitse demossa vuokra-ajaksi 6–168 tuntia.'
  if (id > 13 && h % 24) return 'Tarvikkeita vuokrataan täysiksi vuorokausiksi.'
  if (!units) return 'Saatavuutta ei ole varmistettu.'
  if (id && !available(id)) return 'Kalusto on varattu. Valitse toinen aika.'
  return ''
}
function dateInput(key, label) {
  const t = state[key],
    d = date(t)
  return `<div class="when"><label>${label}<input type="date" aria-label="${label}päivä" id="${key}Date" value="${d}" min="${today()}" max="${key === 'start' ? maxDay() : shift(maxDay(), 7)}"></label>
 <select aria-label="${label}aika" id="${key}Time">${hours(d)
   .map((x) => option(x, hourLabel(x), x === t))
   .join('')}</select></div>`
}
function changeTime(key, e) {
  const old = state[key],
    d = e.target.value
  const t =
    e.target.type === 'date'
      ? e.target.validity.valid && d && (at(d, clock(old)) || at(d, '04:00'))
      : Number(d)
  if (t) {
    if (key === 'start') {
      state.end = t + (duration() > 0 ? duration() : 12) * H
      state.anchor = date(t)
    }
    state[key] = t
  }
  error = t ? '' : 'Päivä ei ole valittavissa. Tarkista vuokra-aika.'
  render()
}
function adjust(id) {
  state.id = id
  if (id > 13) {
    state.gear = 0
    if (duration() % 24) state.end = state.start + 24 * H
  }
}
function select(id, t = state.start) {
  const h = duration()
  state.start = t
  state.end = t + (h >= 6 && h <= 168 ? h : 12) * H
  adjust(id)
  state.only = false
  error = ''
  render()
}
function setView(day, view) {
  error = ''
  state.anchor = day
  state.view = view
  state.only = false
  render()
}
function navigate(n) {
  let { view, anchor } = state
  let next =
    view === 2
      ? shift(anchor.slice(0, 8) + '01', n < 0 ? -1 : 32).slice(0, 8) + '01'
      : shift(anchor, n * (view === 1 ? 7 : 1))
  setView(next, view)
}
function cell(v, a, b) {
  const dayView = state.view === 0
  const h = v.id > 13 && duration() % 24 ? 24 : duration() >= 6 && duration() <= 168 ? duration() : 12
  let t = dayView ? a : at(date(a), clock(state.start)) || a
  const past = b <= Date.now() || a > horizon()
  const open = (x) => x > Date.now() && x <= horizon() && available(v.id, x, x + h * H)
  const blocked = !past && !available(v.id, a, b)
  const pieces = []
  let partial = false
  if (!dayView && !past) {
    for (let x = a; x < b; x += H) {
      if (x <= Date.now() || !available(v.id, x, x + H)) {
        pieces.push(
          `<i class="${x <= Date.now() ? 'elapsed' : ''}" style="left:${(100 * (x - a)) / (b - a)}%;width:${(100 * H) / (b - a) + 0.1}%"></i>`,
        )
      }
    }
    partial = pieces.length > 0 && pieces.length < (b - a) / H
    if (!open(t)) t = hours(date(a)).find(open)
  }
  const disabled = past || !t || !open(t)
  const selected = state.id === v.id && state.start < b && state.end > a && available(v.id)
  const title = v.name + ' · ' + (disabled ? stamp(a) + ' – ei vapaata aikaa' : stamp(t) + ' – ' + h + ' h')
  return `<button class="slot ${past ? 'past' : blocked && !partial ? 'reserved' : ''} ${selected ? 'chosen' : ''}" aria-label="${title}" title="${title}" data-pick="${v.id}" data-time="${t || 0}" ${disabled ? 'disabled' : ''}>
 ${!past && blocked && !partial ? '×' : selected ? '✓' : disabled ? '–' : ''}${partial ? '<span>' + pieces.join('') + '</span>' : ''}</button>`
}
function heading(t) {
  const d = date(t)
  return `<div class="tick ${d === today() ? 'now' : ''}">${state.view === 0 ? hourLabel(t) : weekday(d) + '<b>' + Number(d.slice(8)) + '.' + Number(d.slice(5, 7)) + '.</b>'}</div>`
}
function timeline() {
  const { id, group, anchor, view, only } = state
  const cells = period(anchor, view)
  let list = fleet.filter((v) => v.day && (!group || v.group === group) && (!only || !invalid(v.id)))
  if (id) list.sort((a, b) => (b.id === id) - (a.id === id))
  const labels = cells.map(([a]) => heading(a)).join('')
  const dateRange =
    view === 2
      ? month(anchor)
      : stamp(cells[0][0]).slice(0, 10) + (view === 1 ? ' – ' + stamp(cells.at(-1)[0]).slice(0, 10) : '')
  const rows = list
    .map((v) => {
      const valid = !invalid(v.id)
      const show = expanded === v.id
      const row = `<button class="rowInfo" data-vehicle="${v.id}" ${mobile.matches ? 'aria-expanded="' + show + '"' : ''}>${picture(v, true)}<span><b>${v.name}</b><small>${v.model}</small><small>${v.lic ? v.lic + '-kortti · ' : v.group === 4 ? 'Yhdistelmä · ' : ''}${price(v)}</small></span>${mobile.matches ? icon('down') : ''}</button>`
      const slots = !mobile.matches || show ? cells.map(([a, b]) => cell(v, a, b)).join('') : ''
      return `<div class="vehicleRow ${id === v.id ? 'picked' : ''}">${row}${
        mobile.matches
          ? `<div class="mobileChoice">${valid ? '<button data-choose="' + v.id + '">Valitse ' + icon('arrow') + '</button>' : 'Ei vapaana valitulle ajalle'}</div>${show ? '<div class="strip"><div class="slots">' + labels + '</div><div class="slots">' + slots + '</div></div>' : ''}`
          : `<div class="slots">${slots}</div>`
      }</div>`
    })
    .join('')
  return `<div class="toolbar">
 <select aria-label="Kalustoluokka" id="category">${groups.map((g, i) => option(i, g, i === group)).join('')}</select>
 <div class="seg">${['Päivä', 'Viikko', 'Kuukausi'].map((v, i) => `<button data-view="${i}" aria-pressed="${view === i}">${v}</button>`).join('')}</div>
 <button id="today">Tänään</button></div>
 <div class="navigation">${arrow(-1, 'Edellinen jakso')}<b>${dateRange}</b>${arrow(1, 'Seuraava jakso')}</div>
 <div class="legend"><span>Vapaa</span><span>Varattu</span><span>Valittu</span><span>Ei valittavissa</span></div>
 <div class="timeline" data-view="${view}" style="--cells:${cells.length};--cell:${view === 0 ? 83 : view === 2 ? 58 : 62}px">
 ${
   mobile.matches
     ? `<div class="dateRail">${cells.map(([t]) => `<button data-day="${t}" class="${(view === 0 ? state.start === t : date(state.start) === date(t)) ? 'active' : ''}" ${(view === 0 ? t <= Date.now() : date(t) < today()) || t > horizon() ? 'disabled' : ''}>${heading(t)}</button>`).join('')}</div>`
     : `<div class="ruler"><b>Kalusto · ${list.length}</b><div class="slots">${labels}</div></div>`
 }
 ${units ? rows || '<p class="empty">Ei vapaita vaihtoehtoja. Muuta ajankohtaa tai suodatusta.</p>' : '<p class="empty">Saatavuus tarkistetaan palvelimelta.</p>'}
 </div>`
}
function summary() {
  const v = vehicle(state.id)
  if (!v) return ''
  const h = duration(),
    total = receipt ? receipt.total : quote(v, h, state.gear)
  const review = state.step === 2
  const msg = receipt || pending ? '' : invalid()
  return `<aside class="summary">
 ${picture(v, true)}
 <div class="sumText">
 <small>${v.model}</small><h3>${v.name}</h3>
 <div class="specs">${specs(v)}</div>
 <p class="stickyTime">${stamp(state.start).slice(0, 5)}. ${clock(state.start)} – ${stamp(state.end).slice(0, 5)}. ${clock(state.end)}</p>
 <div class="line">Nouto <b>${dates(state.start)}</b></div>
 <div class="line">Palautus <b>${dates(state.end)}</b></div>
 <div class="line">Kesto <b>${h > 0 ? h + ' h' : '–'}</b></div>
 ${state.gear ? '<p>Toiveet · ' + ['', '10 muuttolaatikkoa', 'Nokkakärryt', '10 muuttolaatikkoa ja nokkakärryt'][state.gear] + '</p>' : ''}
 <p>${conditions(v)}</p>
 </div>
 <div class="bottom">
 <div class="total">${h > 24 ? 'Hinta-arvio' : 'Hinta'} <b>${total && h > 0 ? total + ' €' : 'Kysy tarjous'}</b></div>
 ${msg ? '<p class="warning">' + msg + '</p>' : ''}
 ${!review && !receipt ? `<button class="btn gold" id="continue" ${msg ? 'disabled' : ''}>Jatka ${icon('arrow')}</button>` : ''}
 </div></aside>`
}
function review() {
  return `<section class="review">
 <button class="link" id="edit">${icon('left')} Muokkaa varausta</button>
 <h2>Tarkista varaus</h2>
 ${
   state.id <= 13
     ? `<h3>Lisävarustetoiveet</h3>
 <p>Toiveet lisätään hintaan. Niiden saatavuus varmistetaan erikseen.</p>
 ${[1, 2].map((n, i) => `<label class="check"><input type="checkbox" data-extra="${n}" ${state.gear & n ? 'checked' : ''}>${i ? 'Nokkakärryt · 10 € / vrk' : '10 muuttolaatikkoa · 5 € / vrk'}</label>`).join('')}`
     : ''
 }
 <h3>Nouto ja palautus</h3><p>Vasarakatu 8 D, 37150 Nokia. Kaikki ajat ovat Suomen aikaa. Muut kuin 12 ja 24 tunnin ajoneuvohinnat vahvistetaan erikseen. Usean vuorokauden arvio perustuu vuorokausihintaan.</p>
 <p>Testivaraus vapautuu automaattisesti 30 minuutissa. Henkilötietoja ei kerätä eikä maksua veloiteta.</p>
 <button class="link" data-legal="privacy">Tietosuojaseloste</button>
 <label class="check"><input id="accept" type="checkbox">Hyväksyn vuokrausehdot ja ymmärrän, että kyseessä on demo.</label>
 <button class="link" data-legal="terms">Lue vuokrausehdot</button>
 <button class="btn gold" disabled id="submit">Tee testivaraus ${icon('arrow')}</button>
 </section>`
}
function result() {
  return `<section class="review"><div class="eyebrow">RK Rent · Demo</div>
 ${
   pending
     ? `<h2>Varmista varauksen tila</h2><p>Yhteys katkesi. Varausta ei ole vahvistettu tässä näkymässä. Yritä uudelleen samalla tunnisteella.</p><button class="btn gold" id="retry">Tarkista ja yritä uudelleen</button>`
     : `<h2>Testivaraus tallennettu</h2><h3>Varausnumero · ${receipt.ref}</h3><p>Ei oikea vuokraus. Varaus poistuu automaattisesti ${stamp(Date.parse(receipt.expires))} Suomen aikaa. Voit perua sen myös tästä.</p>
 <button class="btn outline" id="cancelBooking">Peru testivaraus</button>`
 }</section>`
}
function render() {
  save()
  const { id, step, only } = state
  const final = !!receipt || !!pending,
    first = !final && step === 1
  const previous = $('.timeline')
  const same = previous?.dataset.view === String(state.view)
  const x = same ? previous.scrollLeft : 0,
    y = same ? previous.scrollTop : 0
  const rail = $('.dateRail')?.scrollLeft || 0
  const strip = $('.strip')?.scrollLeft || 0
  const focus = dialog.contains(document.activeElement) ? document.activeElement : null
  const accept = $('#accept')?.checked
  dialog.innerHTML = `<div class="bookBar"><h2>Varauskalenteri</h2><b>Demo</b><span>${final ? 'Varaustiedot' : step + ' / 2 · ' + (first ? 'Aika ja kalusto' : 'Yhteenveto')}</span><button aria-label="Sulje varauskalenteri" class="round close">${icon('close')}</button></div>
 <div class="bookBody"><div class="notice">Testivaraus · Aika vapautuu 30 minuutissa. Ei oikea vuokraus. <a href="tel:+358405514877">Varaa puhelimitse</a></div>
 <div role="status" id="feedback">${error}${!units && first ? (error ? ' <button class="link" id="refresh">Yritä uudelleen</button>' : 'Haetaan saatavuutta…') : ''}</div>
 <div class="layout ${id ? 'withSummary' : ''} ${first ? 'choose' : 'verify'}">
 ${
   first
     ? `<section class="selector">
 <div class="searchForm">${dateInput('start', 'Nouto')}${dateInput('end', 'Palautus')}
 <button id="search" class="btn ink">${only ? 'Näytä kaikki' : icon('search') + 'Näytä vapaat'}</button></div>
 <p class="hint">${invalid(0) || 'Suomen aika · ' + duration() + ' h · Valitse noutoaika ruudukosta tai muuta aikoja yllä.'}</p>
 ${timeline()}</section>`
     : final
       ? result()
       : review()
 }
 ${summary()}</div></div>`
  if (first) {
    for (const key of ['start', 'end']) {
      $('#' + key + 'Date').onchange = (e) => changeTime(key, e)
      $('#' + key + 'Time').onchange = (e) => changeTime(key, e)
    }
    $('.timeline').scrollTo(x, y)
    if (!same && state.view !== 1) {
      const tick = $('.ruler .tick')
      const i = period(state.anchor, state.view).findIndex(([a, b]) => state.start >= a && state.start < b)
      if (tick && i >= 0) $('.timeline').scrollLeft = Math.max(0, i - 1) * tick.offsetWidth
    }
    if (mobile.matches) {
      $('.dateRail').scrollLeft = same ? rail : Math.max(0, ($('.dateRail .active')?.offsetLeft || 0) - 90)
      if ($('.strip')) $('.strip').scrollLeft = strip
      swipe($('.navigation'), navigate)
    }
    $('#category').onchange = (e) => {
      state.group = +e.target.value
      state.id = 0
      state.gear = 0
      expanded = 0
      render()
    }
  } else if (!final) {
    $('#accept').checked = !!accept
    $('#accept').onchange = () => ($('#submit').disabled = !$('#accept').checked || !!invalid())
    $('#accept').onchange()
  }
  if (focus) {
    const attr = ['data-view', 'data-nav', 'data-extra', 'data-vehicle'].find((k) => focus.hasAttribute(k))
    const target = focus.id
      ? $('#' + focus.id)
      : attr
        ? dialog.querySelector('[' + attr + '="' + focus.getAttribute(attr) + '"]')
        : null
    target?.focus({ preventScroll: true })
  }
}
function reset(message) {
  error = message
  receipt = pending = null
  state = fresh(0)
  expanded = 0
  render()
  dialog.scrollTop = 0
}
async function refresh() {
  if (working || !dialog.open) return
  const seq = ++generation
  try {
    const data = await rpc('rk2_calendar')
    if (seq !== generation) return
    if (!Array.isArray(data) || !data.length) throw Error()
    // PostgREST serialises tstzrange endpoints as ISO strings, the planner uses epoch ms.
    for (const unit of data) {
      unit.blocks = unit.blocks.map(([start, end]) => {
        const a = Date.parse(start),
          b = Date.parse(end)
        if (!(a < b)) throw Error('Virheellinen aikaväli')
        return [a, b]
      })
    }
    const changed = JSON.stringify(data) !== JSON.stringify(units)
    units = data
    if (receipt && Date.parse(receipt.expires) <= Date.now()) {
      reset('Testivarauksen aika päättyi.')
      return
    }
    if (error.startsWith('Yhteysvirhe')) error = ''
    if (changed && !receipt && !pending) render()
    if (receipt && receipt.key) {
      const current = await rpc('rk2_status', { k: receipt.key })
      if (seq === generation && (!current || current.state === 'ended')) reset('Testivaraus on päättynyt.')
    }
  } catch {
    if (seq !== generation || receipt || pending) return
    error = 'Yhteysvirhe. Saatavuutta ei voitu tarkistaa. '
    units = null
    render()
  }
}
async function transaction(cancel = false) {
  if (working) return
  working = true
  generation++
  dialog.querySelector('.layout').inert = true
  $('.bookBar .close').disabled = true
  $('#feedback').textContent = 'Käsitellään…'
  try {
    if (cancel) {
      const cancelled = await rpc('rk_cancel', { k: receipt.key })
      reset(cancelled ? 'Testivaraus on poistettu.' : 'Testivaraus ei ole enää voimassa.')
    } else {
      const { id, start, end, gear } = state
      pending = pending || crypto.randomUUID()
      save()
      const res = await rpc('rk2_book', {
        v: id,
        pickup: new Date(start).toISOString(),
        return_at: new Date(end).toISOString(),
        gear,
        k: pending,
        expected: quote(vehicle(id), duration(), gear),
      })
      if (res?.state === 'ok' && res.ref && Date.parse(res.expires) > Date.now()) {
        receipt = { ...res, key: pending }
        error = ''
      } else {
        state.step = 1
        error =
          {
            limit: 'Demon tuntiraja on täynnä. Yritä myöhemmin.',
            busy: 'Aika varattiin juuri. Valitse toinen aika.',
            price: 'Hinta muuttui. Tarkista hinnasto.',
            ended: 'Testivaraus on päättynyt.',
          }[res?.state] || 'Varausta ei voitu vahvistaa. Tarkista ajat.'
      }
      pending = null
    }
  } catch {
    error = cancel ? 'Peruutusta ei voitu varmistaa. Yritä uudelleen.' : 'Tallennusta ei voitu varmistaa.'
  } finally {
    working = false
    render()
    dialog.scrollTop = 0
    refresh()
  }
}
dialog.addEventListener('change', (e) => {
  if (e.target.dataset.extra) {
    state.gear ^= +e.target.dataset.extra
    render()
  }
})
dialog.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b || working) return
  const d = b.dataset
  if (d.nav) navigate(+d.nav)
  if (d.view) {
    const selected = date(state.start)
    const sameMonth = selected.slice(0, 7) === state.anchor.slice(0, 7)
    const focusDay = state.view === 2 && sameMonth ? selected : state.anchor
    setView(focusDay, +d.view)
  }
  if (d.day) {
    const t = +d.day
    const start =
      state.view === 0 ? t : at(date(t), clock(state.start)) || hours(date(t)).find((x) => x > Date.now())
    if (start && start > Date.now()) {
      state.end = start + duration() * H
      state.start = start
      render()
    }
  }
  if (d.pick) {
    const changed = state.view !== 0 && clock(+d.time) !== clock(state.start)
    select(+d.pick, +d.time)
    if (changed)
      $('#feedback').textContent =
        'Valittu kellonaika ei ollut vapaa. Tarkista ehdotettu noutoaika ' + hourLabel(state.start) + '.'
  }
  if (d.choose) select(+d.choose)
  if (d.vehicle) {
    if (mobile.matches) {
      expanded = expanded === +d.vehicle ? 0 : +d.vehicle
      render()
    } else select(+d.vehicle)
  }
  switch (b.id) {
    case 'search':
      state.only = !state.only
      state.id = 0
      state.gear = 0
      state.anchor = date(state.start)
      error = ''
      render()
      break
    case 'today':
      setView(today(), state.view)
      break
    case 'continue':
      if (!invalid()) {
        state.step = 2
        render()
        dialog.scrollTop = 0
        $('#edit').focus({ preventScroll: true })
      }
      break
    case 'edit':
      state.step = 1
      render()
      dialog.scrollTop = 0
      break
    case 'submit':
      if ($('#accept').checked && !invalid()) transaction()
      break
    case 'retry':
      transaction()
      break
    case 'cancelBooking':
      transaction(true)
      break
    case 'refresh':
      refresh()
      break
  }
})
dialog.oncancel = (e) => {
  if (working) e.preventDefault()
}
dialog.onclose = () => {
  clearInterval(timer)
  generation++
  delete sessionStorage.rkOpen
}
mobile.onchange = () => {
  if (dialog.open) render()
}
export function book(id) {
  const prev = JSON.parse(sessionStorage.rkDraft || '{}')
  pending = prev.pending
  receipt = prev.receipt
  state = (receipt || pending || id === undefined) && prev.state ? prev.state : fresh(id || 0)
  expanded = state.id
  error = ''
  units = null
  sessionStorage.rkOpen = '1'
  render()
  openDialog(dialog)
  refresh()
  clearInterval(timer)
  timer = setInterval(refresh, 15000)
}
