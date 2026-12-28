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
  quote, breakdown, extras,
} from './time.js?v=light16'
import { field, openPicker } from './picker.js'
import { rpc } from './api.js'

const dialog = $('#booking'),
  mobile = matchMedia('(max-width:900px), (max-width:960px) and (max-height:500px)')
const today = () => date(Date.now())
const horizon = () => Date.now() + 180 * D
const arrow = (n, label) =>
  `<button class="round" data-nav="${n}" aria-label="${label}">${icon(n < 0 ? 'left' : 'arrow')}</button>`
const dates = (t) => `${stamp(t).slice(0, 10)} klo ${hourLabel(t)}`
const option = (val, label, active) => `<option value="${val}" ${active ? 'selected' : ''}>${label}</option>`
let sheetOpen = false,
  folded = false,
  beforeSheet = 0
const brief = matchMedia('(max-height:690px)')
const animations = matchMedia('(prefers-reduced-motion:no-preference)')
const animate = (el, frames, ms = 340) =>
  animations.matches && el?.animate(frames, { duration: ms, easing: 'cubic-bezier(.2,.7,.25,1)' })
let state,
  units,
  timer,
  generation = 0,
  working = false,
  error = '',
  receipt,
  pending,
  expanded = 0
const save = () => (sessionStorage.rk3Draft = JSON.stringify({ state, pending, receipt }))
function fresh(id) {
  const start = at(shift(today(), 1), '09:00')
  return {
    id,
    first: id,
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

function interval(full = false) {
  const { start, end } = state
  const same = date(start) === date(end)
  const part = (t) => stamp(t).slice(0, full ? 10 : 6)
  return part(start) + ' · ' + hourLabel(start) + ' – ' + (same ? '' : part(end) + ' · ') + hourLabel(end)
}
function changeTime(key, value, time) {
  const old = state[key]
  let t = time ? Number(value) : at(value, clock(old)) || at(value, '04:00')
  if (!time) {
    const valid = hours(value).filter((a) =>
      key === 'start'
        ? a > Date.now() && a <= horizon()
        : a >= state.start + 6 * H && a <= state.start + 168 * H,
    )
    if (!valid.includes(t)) t = valid[0]
  }
  if (!t) return
  if (key === 'start') {
    state.end = t + (duration() > 0 ? duration() : 12) * H
    state.anchor = date(t)
  }
  state[key] = t
  state.only = false
  error = ''
  render()
  animate($('#' + key + (time ? 'Time' : 'Date')), [
    { background: '#604a11', transform: 'scale(.97)' },
    { transform: 'scale(1)' },
  ])
}
function searchPanel() {
  const h = duration()
  if (folded)
    return `<div class="shortDate">${icon('calendar')}<span>${interval(true)}<small>${h} h · Suomen aika</small></span><button id="unfold">${icon('edit')} Muuta</button></div>`
  return `<div class="searchForm">${field('start', 'Nouto', state.start)}${field('end', 'Palautus', state.end)}
 <button id="search" class="btn gold" ${!units || invalid(0) ? 'disabled' : ''}>${icon('search')} Näytä vapaat${h > 0 ? ' · ' + h + ' h' : ''}</button></div>`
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
  if (mobile.matches) folded = true
  expanded = id
  error = ''
  render()
  if (mobile.matches)
    $('.picked')?.scrollIntoView({ block: 'nearest', behavior: animations.matches ? 'smooth' : 'instant' })
  animate($('.dock, .choose .summary'), [{ transform: 'translateY(15px)' }, { transform: 'translateY(0)' }])
}
function setView(day, view) {
  error = ''
  const dir = day >= state.anchor ? 1 : -1
  state.anchor = day
  state.view = view
  render()
  animate($('.timeline'), [
    { transform: 'translateX(' + dir * 16 + 'px)', opacity: 0.55 },
    { transform: 'translateX(0)', opacity: 1 },
  ])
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
  let t = dayView ? a : date(a) === date(state.start) ? state.start : at(date(a), clock(state.start)) || a
  const past = b <= Date.now() || a > horizon()
  const open = (x) => x > Date.now() && x <= horizon() && available(v.id, x, x + h * H)
  const blocked = !past && !available(v.id, a, b)
  const pieces = []
  let partial = false
  if (!dayView && !past) {
    if (blocked || a <= Date.now())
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
  const reserved = !past && blocked && !partial
  const title =
    v.name +
    ' · ' +
    (reserved ? 'Varattu · ' : selected ? 'Valittu · ' : disabled ? 'Ei valittavissa · ' : 'Vapaa · ') +
    (disabled ? stamp(a) + ' – ei vapaata aikaa' : stamp(t) + ' – ' + h + ' h')
  return `<button class="slot ${past ? 'past' : blocked && !partial ? 'reserved' : ''} ${selected ? 'chosen' : ''}" aria-label="${title}" title="${title}" data-pick="${v.id}" data-time="${t || 0}" ${disabled ? 'disabled' : ''}>
 ${reserved ? icon('close') : selected ? icon('check') : disabled ? '–' : '<i class="freeDot"></i>'}${partial ? '<span>' + pieces.join('') + '</span>' : ''}</button>`
}
function heading(t) {
  const d = date(t)
  return `<div class="tick ${d === today() ? 'now' : ''}">${state.view === 0 ? hourLabel(t) : weekday(d) + '<b>' + Number(d.slice(8)) + (mobile.matches ? '' : '.' + Number(d.slice(5, 7)) + '.') + '</b>'}</div>`
}
function timeline() {
  const { id, group, anchor, view, only } = state
  const cells = period(anchor, view)
  let list = fleet.filter((v) => v.day && (!group || v.group === group) && (!only || !invalid(v.id)))
  const lead = mobile.matches ? state.first : id
  if (lead) list.sort((a, b) => (b.id === lead) - (a.id === lead))
  const labels = cells.map(([a]) => heading(a)).join('')

  let dateRange = view === 2 ? month(anchor) : stamp(cells[0][0]).slice(0, 10)
  if (view === 1) {
    const from = date(cells[0][0]),
      to = date(cells[6][0])
    dateRange =
      stamp(cells[0][0]).slice(0, from.slice(0, 7) === to.slice(0, 7) ? 3 : 6) +
      '–' +
      stamp(cells[6][0]).slice(0, 10)
  }
  const rows = list
    .map((v) => {
      const valid = !invalid(v.id)
      const show = expanded === v.id
      const row = `<button class="rowInfo" data-vehicle="${v.id}" ${mobile.matches ? 'aria-expanded="' + show + '"' : ''}>${picture(v, true)}<span><b>${v.name}</b><small>${v.model}</small><small>${v.lic ? v.lic + '-kortti · ' : v.group === 4 ? 'Yhdistelmä · ' : ''}${price(v)}</small></span>${mobile.matches ? icon('down') : ''}</button>`
      const slots = !mobile.matches || show ? cells.map(([a, b]) => cell(v, a, b)).join('') : ''
      return `<div class="vehicleRow ${id === v.id ? 'picked' : ''}">
    ${
      mobile.matches
        ? `<div class="rowTop">${row}<button aria-label="Valitse ${v.name}" class="chooseVehicle" data-choose="${v.id}" ${valid ? '' : 'disabled'}>${valid ? (id === v.id ? icon('check') : 'Valitse') : icon('close')}</button></div>
    ${!valid ? '<p class="unavailable">' + invalid(v.id) + '</p>' : ''}
    ${show ? '<div class="strip"><div class="slots">' + labels + '</div><div class="slots">' + slots + '</div></div>' : ''}`
        : row + '<div class="slots">' + slots + '</div>'
    }
    </div>`
    })
    .join('')
  return `<div class="toolbar ${group ? 'filtered' : ''}">
  <label class="cat">${icon('sliders')}<select aria-label="Kalustoluokka" id="category">${groups.map((g, i) => option(i, g, i === group)).join('')}</select>${icon('down')}</label>
  <div class="seg" style="--at:${view}">${['Päivä', 'Viikko', 'Kuukausi'].map((v, i) => `<button data-view="${i}" aria-pressed="${view === i}">${v}</button>`).join('')}</div>
  <div class="navigation">${arrow(-1, 'Edellinen jakso')}<b>${dateRange}</b>${arrow(1, 'Seuraava jakso')}<button id="today">Tänään</button></div>
  </div>
  <div class="legend"><span><i class="freeDot"></i>Vapaa</span><span>${icon('close')}Varattu</span><span>${icon('check')}Valittu</span><span>– Ei valittavissa</span>
  ${only ? '<button id="showAll">Näytä kaikki</button>' : ''}</div>
  <div class="timeline" data-view="${view}" data-anchor="${anchor}" style="--cells:${cells.length};--cell:${view === 0 ? 78 : view === 2 ? 50 : mobile.matches ? 36 : 60}px">
  ${
    mobile.matches
      ? `<div class="dateRail slots">${cells.map(([t]) => `<button data-day="${t}" class="${(view === 0 ? state.start === t : date(state.start) === date(t)) ? 'active' : ''}" ${(view === 0 ? t <= Date.now() : date(t) < today()) || t > horizon() ? 'disabled' : ''}>${heading(t)}</button>`).join('')}</div>`
      : `<div class="ruler"><b>Kalusto <span>${list.length}</span></b><div class="slots">${labels}</div></div>`
  }
  ${units ? rows || '<p class="empty">Ei vapaita vaihtoehtoja. Muuta ajankohtaa tai suodatusta.</p>' : '<p class="empty">Saatavuus tarkistetaan palvelimelta.</p>'}
  </div>`
}
function extraOptions() {
  return extras.map(({bit, title, rate}) =>
    `<label class="check"><input type="checkbox" data-extra="${bit}" ${state.gear & bit ? 'checked' : ''}>${title} · ${rate} € / vrk</label>`,
  ).join('')
}

function charges(v, h) {
  if (h <= 0) return ''
  const { base, days, items } = breakdown(v, h, state.gear)
  const tariff = h === 12 ? '12 h' : days + ' × ' + v.day + ' € / vrk'
  const included = v.group <= 3
    ? `<div class="charge"><span>Ajokilometrit · 300 km</span><strong>Sisältyy</strong></div>
       <p>Lisäkilometrit maksavat 0,30 €/km. Esimerkiksi 350 km:n ajosta tulee 15 € lisää. Polttoaine ei sisälly hintaan. Palauta tankki täynnä.</p>
       <p>Omavastuu on 2 000 €. Sitä ei lisätä vuokraan.</p>`
    : `<p>${conditions(v)}</p>`
  return `<section class="charges" aria-label="Hintaerittely">
    <h4>Hintaerittely</h4>
    <div class="charge"><span>Vuokra · ${base ? tariff : h + ' h'}</span><b>${base ? base + ' €' : 'Tarjous'}</b></div>
    ${items.map(item => `<div class="charge"><span>${item.title}<small>${days} × ${item.rate} € / vrk</small></span><b>+ ${item.amount} €</b></div>`).join('')}
    ${!base ? '<p>Tälle ajalle ei ole kiinteää hintaa. Vuokraamo vahvistaa kokonaishinnan erikseen.</p>' : h > 24 ? '<p>Arvio perustuu vuorokausihintaan. Vuokraamo vahvistaa hinnan erikseen.</p>' : ''}
    ${items.length ? '<p>Lisävarusteet veloitetaan alkavalta vuorokaudelta. Saatavuus vahvistetaan erikseen.</p>' : ''}
    ${included}
  </section>`
}

function summary() {
  const v = vehicle(state.id)
  if (!v) return ''
  const h = duration(),
    total = receipt ? receipt.total : quote(v, h, state.gear)
  const review = state.step === 2
  const msg = receipt || pending ? '' : invalid()

  const next = `<button class="btn gold" id="continue" ${msg ? 'disabled' : ''}>Jatka ${icon('arrow')}</button>`
  const cost = total && h > 0 ? total + ' €' : 'Kysy tarjous'
  const docked = mobile.matches && !review && !pending && !receipt
  if (docked && !sheetOpen)
    return `<aside class="dock" aria-label="Valittu ajoneuvo">
 <button class="lift" id="expand" aria-label="Laajenna yhteenveto, ${v.name}, ${cost}" aria-expanded="false">
 ${picture(v, true)}<span><span class="dockLine"><strong>${v.name}</strong><b>${cost}</b></span><span class="dockPeriod">${msg ? 'Tarkista vuokra-aika' : interval()}</span></span></button>${next}</aside>`
  return `<aside class="summary ${docked ? 'sheet' : ''}" aria-label="Varauksen yhteenveto">
 ${docked ? '<button id="collapse" class="lift" aria-expanded="true" aria-label="Pienennä yhteenveto">Yhteenveto ' + icon('down') + '</button>' : ''}
 <div class="sumScroll">${picture(v, true)}
 <div class="sumText">
 <small>${v.model}</small><h3>${v.name}</h3>
 <div class="specs">${specs(v, 10)}</div>
 <p>${v.description}</p>
 <div class="line">Nouto <b>${dates(state.start)}</b></div>
 <div class="line">Palautus <b>${dates(state.end)}</b></div>
 <div class="line">Kesto <b>${h > 0 ? h + ' h' : '–'}</b></div>
 ${!review && v.id <= 13 ? '<h4>Lisävarustetoiveet</h4>' + extraOptions() : ''}
 ${charges(v, h)}
 </div></div>
 <div class="bottom">
 <div class="total" aria-live="polite">${total && h > 24 ? 'Hinta-arvio' : 'Yhteensä'} <b>${cost}</b></div>
 ${msg ? '<p class="warning">' + msg + '</p>' : ''}
 ${!review && !receipt ? next : ''}
 </div></aside>`
}

function review() {
  const amount = quote(vehicle(state.id), duration(), state.gear)
  return `<section class="review">
 <button class="link" id="edit">${icon('left')} Muokkaa varausta</button>
 <h2>Tarkista varaus</h2>
 ${
   state.id <= 13
     ? `<h3>Lisävarustetoiveet</h3>
 <p>Toiveet lisätään hintaan. Niiden saatavuus varmistetaan erikseen.</p>
 ${extraOptions()}`
     : ''
 }
 <h3>Nouto ja palautus</h3><p>Vasarakatu 8 D, 37150 Nokia. Kaikki ajat ovat Suomen aikaa. Muut kuin 12 ja 24 tunnin ajoneuvohinnat vahvistetaan erikseen. Usean vuorokauden arvio perustuu vuorokausihintaan.</p>
 <p>Testivaraus vapautuu automaattisesti 30 minuutissa. Henkilötietoja ei kerätä eikä maksua veloiteta.</p>
 <button class="link" data-legal="privacy">Tietosuojaseloste</button>
 <div class="reviewTotal" aria-live="polite"><span>${amount && duration() > 24 ? 'Hinta-arvio' : 'Yhteensä'}</span><b>${amount ? amount + ' €' : 'Kysy tarjous'}</b></div>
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
     : `<div class="success">${icon('check')}</div><h2>Testivaraus tallennettu</h2><h3>Varausnumero · ${receipt.ref}</h3><p>Ei oikea vuokraus. Varaus poistuu automaattisesti ${stamp(Date.parse(receipt.expires))} Suomen aikaa. Voit perua sen myös tästä.</p>
 <button class="btn outline" id="cancelBooking">Peru testivaraus</button>`
 }</section>`
}
function render() {
  save()
  const { id, step } = state
  const final = !!receipt || !!pending,
    first = !final && step === 1
  const previous = $('.timeline')
  const same = previous?.dataset.view === String(state.view) && previous.dataset.anchor === state.anchor
  const x = same ? previous.scrollLeft : 0,
    y = same ? previous.scrollTop : 0
  const rail = $('.dateRail')?.scrollLeft || 0
  const strip = $('.strip')?.scrollLeft || 0
  const focus = dialog.contains(document.activeElement) ? document.activeElement : null
  const accept = $('#accept')?.checked

  const scroll = $('.bookBody')?.scrollTop || 0
  const sumY = $('.sumScroll')?.scrollTop || 0
  const dock = mobile.matches && id && first
  dialog.classList.toggle('sheetOpen', !!dock && sheetOpen)
  dialog.innerHTML = `<div class="bookBar"><img src="img/logo.png" alt="RK Rent"><h2>Varauskalenteri</h2><b>Demo</b><span>${final ? 'Varaustiedot' : step + ' / 2 · ' + (first ? 'Aika ja kalusto' : 'Yhteenveto')}</span><button aria-label="Sulje varauskalenteri" class="round close">${icon('close')}</button></div>
 <div class="bookBody" ${dock && sheetOpen ? 'inert' : ''}><div class="notice">Testivaraus vapautuu 30 minuutissa. <a href="tel:+358405514877">Varaa puhelimitse</a></div>
 <div role="status" id="feedback">${error}${!units && first ? (error ? ' <button class="link" id="refresh">Yritä uudelleen</button>' : 'Haetaan saatavuutta…') : ''}</div>
 <div class="layout ${id ? 'withSummary' : ''} ${first ? 'choose' : 'verify'} ${final ? 'complete' : ''}">
 ${
   first
     ? `<section class="selector">${searchPanel()}
 ${units && invalid(0) ? '<p class="warning">' + invalid(0) + '</p>' : ''}
 ${timeline()}</section>`
     : final
       ? result()
       : review()
 }
 ${dock ? '' : summary()}</div></div>${dock ? summary() : ''}`
  $('.bookBody').scrollTop = scroll
  if ($('.sumScroll')) $('.sumScroll').scrollTop = sumY
  if (dock) bindLift()
  if (first) {
    $('.timeline').scrollTo(x, y)
    if (!same && state.view !== 1) {
      const tick = $('.ruler .tick')
      const i = period(state.anchor, state.view).findIndex(([a, b]) => state.start >= a && state.start < b)
      if (tick && i >= 0) $('.timeline').scrollLeft = Math.max(0, i - 1) * tick.offsetWidth
    }
    if (mobile.matches) {
      $('.dateRail').scrollLeft = same ? rail : Math.max(0, ($('.dateRail .active')?.offsetLeft || 0) - 90)
      if ($('.strip')) $('.strip').scrollLeft = same ? strip : $('.dateRail').scrollLeft
      swipe($('.navigation'), navigate)
    }
    $('#category').onchange = (e) => {
      state.group = +e.target.value
      if (state.group && vehicle(state.id)?.group !== state.group) {
        state.id = 0
        state.gear = 0
      }
      expanded = state.id
      if (mobile.matches && !invalid(0)) folded = true
      render()
      animate($('.timeline'), [
        { transform: 'translateY(12px)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ])
    }
  } else if (!final) {
    $('#accept').checked = !!accept
    $('#accept').onchange = () => ($('#submit').disabled = !$('#accept').checked || !!invalid())
    $('#accept').onchange()
  }
  if (focus) {
    const attr = ['data-view', 'data-nav', 'data-extra', 'data-vehicle', 'data-day', 'data-choose'].find(
      (k) => focus.hasAttribute(k),
    )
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
  sheetOpen = false
  folded = false
  state = fresh(0)
  expanded = 0
  render()
  $('.bookBody').scrollTop = 0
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
    $('.bookBody').scrollTop = 0
    refresh()
  }
}
dialog.addEventListener('change', (e) => {
  if (e.target.dataset.extra) {
    state.gear ^= +e.target.dataset.extra
    if ($('#accept')) $('#accept').checked = false
    render()
    for (const el of $$('.total b, .reviewTotal b')) {
      animate(el, [{transform: 'translateY(5px)', opacity: .5}, {transform: 'none', opacity: 1}], 240)
    }
  }
})
dialog.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b || working) return
  const d = b.dataset
  if (d.field) openPicker(b, state, horizon(), changeTime)
  if (d.nav) navigate(+d.nav)
  if (d.view) {
    const prior = state.view
    const selected = date(state.start)
    const sameMonth = selected.slice(0, 7) === state.anchor.slice(0, 7)
    const focusDay =
      (state.view === 2 && sameMonth) ||
      (state.view === 1 && +d.view === 0 && selected >= state.anchor && selected <= shift(state.anchor, 6))
        ? selected
        : state.anchor
    setView(focusDay, +d.view)
    animate(
      $('.seg [aria-pressed=true]'),
      [{ transform: 'translateX(' + (prior - +d.view) * 55 + '%)' }, { transform: 'none' }],
      230,
    )
  }
  if (d.day) {
    const t = +d.day
    const start =
      state.view === 0
        ? t
        : [at(date(t), clock(state.start)), ...hours(date(t))].find((x) => x > Date.now() && x <= horizon())
    if (start && start > Date.now()) {
      state.end = start + (duration() >= 6 ? duration() : 12) * H
      state.start = start
      render()
      animate($('.dateRail .active'), [{ transform: 'scale(.88)' }, { transform: 'scale(1)' }], 200)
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
      if (expanded) {
        animate($('.strip'), [
          { transform: 'translateY(-9px)', opacity: 0.15 },
          { transform: 'none', opacity: 1 },
        ])
        $('.strip').scrollIntoView({ block: 'nearest' })
      }
    } else select(+d.vehicle)
  }
  switch (b.id) {
    case 'expand':
      toggleSheet(true)
      break
    case 'collapse':
      toggleSheet(false)
      break
    case 'unfold':
      folded = false
      state.only = false
      render()
      $('.bookBody').scrollTop = 0
      $('#startDate').focus({ preventScroll: true })
      break
    case 'showAll':
      state.only = false
      render()
      break
    case 'search':
      if (invalid(0)) {
        error = invalid(0)
        render()
        break
      }
      state.only = true
      if (invalid()) {
        state.id = 0
        state.gear = 0
      }
      folded = true
      state.anchor = date(state.start)
      error = ''
      render()
      $('.bookBody').scrollTop = 0
      animate($('.shortDate'), [
        { transform: 'translateY(-8px)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ])
      break

    case 'today':
      setView(today(), state.view)
      break
    case 'continue':
      if (!invalid()) {
        sheetOpen = false
        state.step = 2
        render()
        $('.bookBody').scrollTop = 0
        animate(
          $('.verify'),
          [
            { transform: 'translateX(30px)', opacity: 0.4 },
            { transform: 'translateX(0)', opacity: 1 },
          ],
          410,
        )
        $('#edit').focus({ preventScroll: true })
      }
      break
    case 'edit':
      state.step = 1
      render()
      $('.bookBody').scrollTop = 0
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
  if (working || sheetOpen) e.preventDefault()
  if (sheetOpen) toggleSheet(false)
}
dialog.onclose = () => {
  clearInterval(timer)
  generation++
  delete sessionStorage.rk3Open
}
brief.onchange = () => {
  if (dialog.open && mobile.matches && !sheetOpen && state.step === 1) {
    folded = brief.matches
    render()
  }
}
mobile.onchange = () => {
  sheetOpen = false
  folded = brief.matches && mobile.matches
  if (dialog.open) render()
}
export function book(id) {
  const prev = JSON.parse(sessionStorage.rk3Draft || '{}')
  pending = prev.pending
  receipt = prev.receipt
  state = (receipt || pending || id === undefined) && prev.state ? prev.state : fresh(id || 0)
  sheetOpen = false
  folded = brief.matches && mobile.matches
  expanded = state.id
  error = ''
  units = null
  sessionStorage.rk3Open = '1'
  render()
  openDialog(dialog)
  $('.bookBody').scrollTop = 0
  refresh()
  clearInterval(timer)
  timer = setInterval(refresh, 15000)
}

function toggleSheet(open) {
  if (open) beforeSheet = $('.bookBody').scrollTop
  sheetOpen = open
  render()
  if (!open) $('.bookBody').scrollTop = beforeSheet
  const sheet = $('.sheet')
  animate(
    sheet || $('.dock'),
    [
      { transform: open ? 'translateY(45%)' : 'translateY(-15px)', opacity: 0.55 },
      { transform: 'none', opacity: 1 },
    ],
    open ? 410 : 260,
  )
  $(open ? '#collapse' : '#expand')?.focus({ preventScroll: true })
}
function bindLift() {
  const el = $('.lift')
  let start
  el.ontouchstart = (e) => {
    start = e.touches[0].clientY
  }
  el.ontouchend = (e) => {
    const dy = e.changedTouches[0].clientY - start
    if ((sheetOpen ? dy : -dy) > 36) {
      if (e.cancelable) e.preventDefault()
      toggleSheet(!sheetOpen)
    }
  }
}
