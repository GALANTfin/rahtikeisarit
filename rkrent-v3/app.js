import {
  play,
  switchVehicle,
  instruments,
  initMotion,
  watchCards,
  unwatchCards,
  closePanel,
} from './motion.js'
import { fleet, groups, vehicle, price, conditions } from './fleet.js'
import { icon, $, $$, picture, specs, swipe, openDialog } from './ui.js'
import { slides, cutout } from './studio.js'
import { book } from './booking.js'
$$('[data-i]').forEach((i) => (i.outerHTML = icon(i.dataset.i)))
const close = `<button class="close round" aria-label="Sulje">${icon('close')}</button>`
const action = (v) =>
  v.day
    ? `<button class="btn gold" data-book="${v.id}">Varaa ${icon('arrow')}</button>`
    : `<a class="btn gold" href="https://wa.me/358405514877?text=${encodeURIComponent('Hei! Haluaisin kysyä lisää aiheesta ' + v.name.toLowerCase() + '.')}">Kysy lisää ${icon('up')}</a>`
function updateOverview(v, index, step) {
  const section = $('#sprinter')
  const stage = $('.showroom')
  section.setAttribute('aria-label', v.name)
  $('.showroom .eyebrow').textContent = v.name + ' · ' + v.half + ' € / 12 h'
  $('.showroom h2').textContent = v.model
  $('.drawing').innerHTML = cutout(index, v).replaceAll('outline' + index, 'overview' + index)
  const spec = key => v.specs.find(([k]) => k === key)?.[2]
  const rows = v.group === 3 ? [
    ['Istumapaikat', spec('people'), v.description],
    ['Polttoaine', spec('fuel'), 'Tarkista polttoainemerkintä ennen tankkausta.'],
    ['Ajokortti', spec('license'), 'Vuorokausihinta on ' + v.day + ' €.'],
  ] : [
    ['Kuormatila', spec('box').split(' × ')[0] + ' m', 'Sisämitat (p × l × k): ' + spec('box') + '.'],
    ['Kantavuus', spec('weight'), v.description],
    v.group === 4
      ? ['Vuorokausihinta', v.day + ' €', 'Tarkista vetoauton sallittu vetomassa ja ajokortin riittävyys.']
      : ['Ohjaamo', spec('people'), 'Tarvitset ' + v.lic + '-kortin.' + (spec('gear') ? ' Vaihteisto: ' + spec('gear') + '.' : '')],
  ]
  $$('.features article').forEach((article, i) => {
    const [label, value, note] = rows[i]
    article.querySelector('small').textContent = '0' + (i + 1) + ' / ' + label
    article.querySelector('h3').textContent = value
    article.querySelector('p').textContent = note
  })
  $('.measure span').textContent = rows[stage.dataset.phase || 0][1]
  $('.features [data-book]').dataset.book = v.id
  section.hidden = false
  if (step) play($('.focusGrid'), [{ opacity: 0.35 }, { opacity: 1 }], 480)
}
function initShowcase() {
  const motion = matchMedia('(prefers-reduced-motion:no-preference)')
  const hero = $('.hero')
  let slide = 0, timer, paused = false
  function schedule() {
    clearTimeout(timer)
    if (paused || document.hidden) return
    timer = setTimeout(() => {
      if ($('dialog[open], #links.open') || $('#sprinter').getBoundingClientRect().bottom <= 0 ||
          $('#direct:active, #featured button:active, .features button:active')) schedule()
      else showcase(1)
    }, 5000)
  }
  document.addEventListener('visibilitychange', schedule)
  window.addEventListener('pageshow', schedule)
  const toggle = document.createElement('button')
  toggle.className = 'round rotation'
  function rotationLabel() {
    toggle.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="' +
      (paused ? 'M3 1L15 8L3 15Z' : 'M3 2h3v12H3zM10 2h3v12h-3z') + '"/></svg>' 
    toggle.setAttribute('aria-label', paused ? 'Jatka automaattista vaihtoa' : 'Pysäytä automaattinen vaihto')
    $('#featured').setAttribute('aria-live', paused ? 'polite' : 'off')
  }
  toggle.onclick = () => {
    paused = !paused
    rotationLabel()
    schedule()
  }
  $('#next').after(toggle)
  rotationLabel()
  function showcase(step = 0) {
    slide = (slide + step + slides.length) % slides.length
    const v = vehicle(slides[slide][0])
    $('.studio').classList.toggle('reverse', v.id === 10)
    switchVehicle(v, cutout(slide, v), step)
    $('#num').textContent = '0' + (slide + 1)
    $('.track').style.setProperty('--pos', slide)
    $('#direct').dataset.book = v.id
    $('#featured').innerHTML =
      `<button data-detail="${v.id}"><small>${v.name}</small><strong>${v.model}</strong></button><div class="specs">${specs(v)}</div><button class="rate" data-book="${v.id}"><b>${v.half} €</b> / 12 h</button>`
    updateOverview(v, slide, step)
    instruments(step)
    schedule()
  }
  showcase()
  function manual(step) {
    paused = true
    rotationLabel()
    showcase(step)
  }
  $('#prev').onclick = () => manual(-1)
  $('#next').onclick = () => manual(1)
  swipe(hero, manual)
  swipe($('#sprinter'), manual)
  hero.onpointermove = (e) => {
    if (motion.matches && e.pointerType === 'mouse')
      $('.studio').style.setProperty('--tilt', (e.clientX / innerWidth - 0.6) * 3 + 'deg')
  }
}
function menu(toggle = false) {
  const open = toggle && !$('#links').classList.contains('open')
  if (!toggle && !$('#links').classList.contains('open')) return
  $('#menu').setAttribute('aria-expanded', open)
  $('#links').classList.toggle('open', open)
  $('#menu').innerHTML = icon(open ? 'close' : 'menu')
}
$('#menu').onclick = () => menu(true)
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menu()
})
function catalog(g = 0) {
  const prior = $('#filters [aria-pressed=true]')?.getBoundingClientRect()
  unwatchCards()
  $('#filters').innerHTML = groups
    .map((name, i) => `<button data-group="${i}" aria-pressed="${g === i}">${name}</button>`)
    .join('')
  $('#cards').innerHTML = fleet
    .filter((v) => !g || v.group === g)
    .map(
      (v, i) => `
 <article class="card" style="--i:${i % 3}">
 <button class="photo" data-detail="${v.id}" aria-label="${v.name}, katso kuvat${v.photos.length > 1 ? ', ' + v.photos.length + ' kuvaa' : ''}">${picture(v, true)}${v.photos.length > 1 ? `<span>${v.photos.length} kuvaa</span>` : ''}</button>
 <div class="body"><small>${v.model}</small><h3>${v.name}</h3>
 ${v.specs.length ? `<div class="specs">${specs(v, 4)}</div>` : `<p>${v.description}</p>`}
 <div class="prices">${v.half ? `<b>${v.half} €</b> / 12 h <span></span>` : ''}${v.day ? `<b>${v.day} €</b> / ${v.half ? '24 h' : 'vrk'}` : 'Kysy tarjous'}</div>
 <div class="actions"><button class="link" data-detail="${v.id}">Katso lisätiedot</button>${action(v)}</div></div></article>`,
    )
    .join('')
  watchCards()
  if (prior) {
    const target = $('#filters [aria-pressed=true]')
    target.focus({ preventScroll: true })
    const after = target.getBoundingClientRect()
    play(
      target,
      [
        { translate: prior.x - after.x + 'px ' + (prior.y - after.y) + 'px', opacity: 0.25 },
        { translate: '0 0', opacity: 1 },
      ],
      330,
    )
  }
}
if ($('#cards')) catalog()
else {
  if (location.hash === '#kalusto') location.replace('kalusto.html')
  initShowcase()
  initHome()
}
function detail(v) {
  const dialog = $('#detail')
  dialog.innerHTML =
    close +
    `<div class="detailGrid"><div class="gallery">
 <div class="large"><img alt="${v.name}">${v.photos.length > 1 ? `<button class="round back" aria-label="Edellinen kuva">${icon('left')}</button><button class="round forward" aria-label="Seuraava kuva">${icon('arrow')}</button>` : ''}</div>
 <div class="thumbs">${v.photos.map((p, i) => `<button aria-label="Kuva ${i + 1}"><img loading="lazy" src="img/${p}.webp" alt=""></button>`).join('')}</div>
 </div><div class="description"><div class="eyebrow">${groups[v.group]}</div><h2>${v.name}</h2><strong>${v.model}</strong><p>${v.description}</p>
 ${v.specs.map(([k, t, s]) => `<div class="line">${icon(k)}${t}<b>${s}</b></div>`).join('')}
 <div class="prices">${v.half ? `<b>${v.half} €</b> / 12 h <span></span>` : ''}${v.day ? `<b>${v.day} €</b> / ${v.half ? '24 h' : 'vrk'}` : 'Kysy tarjous'}</div>
 <p>${conditions(v)}</p>
 <div class="actions"><button class="link" data-legal="terms">Vuokrausehdot</button>${action(v)}</div>
 ${v.day ? '<button class="link availability" data-book="' + v.id + '">' + icon('calendar') + ' Avaa varauskalenteri</button>' : ''}</div></div>`
  let current = 0
  const show = (i) => {
    const dir = i - current >= 0 ? 1 : -1
    current = (i + v.photos.length) % v.photos.length
    $('.large img').onload = () =>
      play(
        $('.large img'),
        [
          { opacity: 0.4, translate: dir * 5 + '% 0', scale: 1.04 },
          { opacity: 1, translate: '0 0', scale: 1 },
        ],
        440,
      )
    $('.large img').src = 'img/' + v.photos[current] + '.webp'
    $$('.thumbs button').forEach((el, j) => {
      el.setAttribute('aria-pressed', j === current)
      if (j === current) el.parentNode.scrollLeft = el.offsetLeft - el.parentNode.clientWidth / 2 + 40
    })
  }
  const move = (n) => show(current + n)
  $$('.thumbs button').forEach((el, j) => (el.onclick = () => show(j)))
  if (v.photos.length > 1) {
    $('.back').onclick = () => move(-1)
    $('.forward').onclick = () => move(1)
  }
  let start
  dialog.ontouchstart = (e) => {
    start = e.touches.length === 1 && !e.target.closest('.thumbs') ? e.touches[0] : null
  }
  dialog.ontouchcancel = () => { start = null }
  dialog.ontouchend = (e) => {
    if (!start) return
    const { clientX, clientY } = start
    start = null
    const dx = e.changedTouches[0].clientX - clientX
    const dy = e.changedTouches[0].clientY - clientY
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.6) return
    const gallery = e.target.closest('.large') && v.photos.length > 1
    if (dx > 0 && (!gallery || current === 0 || clientX < dialog.getBoundingClientRect().left + 48))
      closePanel(dialog, true)
    else if (gallery) move(-Math.sign(dx))
  }
  dialog.onkeydown = (e) => {
    if (e.key === 'ArrowRight') move(1)
    if (e.key === 'ArrowLeft') move(-1)
  }
  show(0)
  openDialog(dialog)
}
function compare() {
  const el = $('#comparison')
  el.innerHTML =
    close +
    '<h2>Vertaa kalustoa</h2><div class="compareGrid">' +
    [1, 2, 3]
      .map(
        (id) =>
          `<div><select aria-label="Ajoneuvo ${id}">${fleet
            .slice(0, 13)
            .map((v) => `<option value="${v.id}" ${v.id === id ? 'selected' : ''}>${v.name}</option>`)
            .join('')}</select><div></div></div>`,
      )
      .join('') +
    '</div>'
  $$('.compareGrid select').forEach((s) => {
    s.onchange = () => {
      const v = vehicle(+s.value)
      s.nextElementSibling.innerHTML =
        picture(v, true) +
        `<b>${v.model}</b>` +
        ['Ajokortti', 'Istumapaikat', 'Kantavuus', 'Sisämitat', 'Tilavuus', 'Vaihteisto']
          .map(
            (t, i) =>
              `<div><small>${i === 3 ? 'Mitat (m)' : t}</small>${v.specs.find((a) => a[1].startsWith(t) || (i === 3 && a[1].startsWith('Lava')))?.[2] || '—'}</div>`,
          )
          .join('') +
        `<p>${price(v)}<br>${v.day} € / 24 h</p>` +
        action(v)
    }
    s.onchange()
  })
  openDialog(el)
}
document.addEventListener('click', (e) => {
  if (e.composedPath().includes($('#menu'))) return
  menu()
  const b = e.target.closest('button,a')
  if (!b) return
  if (b.matches('.close')) closePanel(b.closest('dialog'))
  if (b.matches('.compare,[data-compare]')) compare()
  if (b.dataset.group) catalog(+b.dataset.group)
  if (b.dataset.detail) detail(vehicle(+b.dataset.detail))
  if (b.dataset.legal) {
    $('#legalContent').innerHTML = $('#' + b.dataset.legal).innerHTML
    openDialog($('#legal'))
  }
  if (b.dataset.book) {
    $$('dialog[open]').forEach((d) => d.close())
    book(+b.dataset.book)
  }
})
function initHome() {
  initMotion()
  
  
  // General fleet pictures are kept separate from model-specific galleries.
  const archive = [
    'company',
    'kalustosivun-paakuva',
    'galleriaan2',
    'etusivu-alas-oikealle',
    'galleriaan1',
    'infosivun-alas-oikealle',
    'lmx1',
    'lmx3',
    'lmx4',
    'lmx5',
    'lmx6',
    'lmx7',
    'lmx8',
  ]
  let photo = 0
  function browse(n) {
    photo = (photo + n + archive.length) % archive.length
    const img = $('.archive img')
    img.onload = () => {
      img.classList.toggle('portrait', img.naturalHeight > img.naturalWidth)
      play(img, [{ clipPath: 'inset(0 95% 0 0)' }, { clipPath: 'inset(0)' }], 460)
    }
    img.src = 'img/' + archive[photo] + '.webp'
    img.alt = photo
      ? 'RK Rentin vuokrakalustoa, kuva ' + (photo + 1)
      : 'Rahtikeisareiden kuljetuskalustoa Nokialla'
    $('.archiveNav span').textContent = String(photo + 1).padStart(2, '0') + ' / ' + archive.length
  }
  $$('.archiveNav button').forEach((el, i) => (el.onclick = () => browse(i ? 1 : -1)))
  swipe($('.archive'), browse)
}
if (sessionStorage.rk3Open) book()
