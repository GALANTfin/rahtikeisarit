import { $, $$ } from './ui.js'

const preference = matchMedia('(prefers-reduced-motion:no-preference)')
const ease = 'cubic-bezier(.18,.75,.22,1)'
export function play(el, frames, duration = 500, delay = 0, easing = ease) {
  if (!preference.matches || !el) return
  return el.animate(frames, { duration, delay, easing, fill: 'backwards' })
}
const reveal = (el, delay = 0) =>
  play(
    el,
    [
      { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(18px)' },
      { clipPath: 'inset(0)', transform: 'none' },
    ],
    720,
    delay,
  )
const rise = (el, delay = 0) =>
  play(
    el,
    [
      { transform: 'translateY(20px)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ],
    540,
    delay,
  )

export function switchVehicle(v, html, step) {
  const car = $('#car')
  const old = car.firstElementChild
  if (old && preference.matches) {
    const copy = old.cloneNode(true)
    copy.classList.add('departing')
    copy.setAttribute('aria-hidden', 'true')
    copy.innerHTML = copy.innerHTML.replaceAll('outline', 'exit' + performance.now().toFixed(0) + '-')
    car.after(copy)
    const exit = play(
      copy,
      [
        { opacity: 1 },
        { transform: 'translate3d(' + (step > 0 ? 24 : -5) + '%,0,20px) scale(1.025)', opacity: 0 },
      ],
      300,
      0,
      'cubic-bezier(.5,0,.8,.55)',
    )
    exit.oncancel = exit.onfinish = () => copy.remove()
  }
  car.innerHTML = html
  const model = car.firstElementChild
  // Wait for the photograph before starting a switch, even on a cold cache.
  function drive() {
    if (car.firstElementChild !== model) return
    play(
      model,
      [
        {
          transform: 'perspective(1400px) translate3d(' + (step < 0 ? 34 : -8) + '%,-2%,-235px)',
          opacity: 0,
        },
        { opacity: 1, offset: 0.34 },
        { transform: 'perspective(1400px) translate3d(0,0,0)', opacity: 1 },
      ],
      step ? 700 : 1020,
      step ? 165 : 240,
      'cubic-bezier(.18,.67,.21,1)',
    )
  }
  if (step) {
    const source = new Image()
    source.src = 'img/' + v.photos[0] + '.webp'
    if (source.complete) drive()
    else source.onload = drive
  } else drive()
  play(
    $('.shadow'),
    [
      { opacity: 0, translate: '-14% 0', scale: '.76' },
      { opacity: 0.92, translate: '0 0', scale: '1' },
    ],
    step ? 670 : 970,
    step ? 130 : 240,
  )
}
export function instruments(step) {
  const delay = step ? 135 : 680
  reveal($('#featured button'), delay)
  $$('#featured .specs span').forEach((el, i) => rise(el, delay + 80 + i * 85))
  play(
    $('.rate b'),
    [
      { opacity: 0, transform: 'translateY(-12px)' },
      { opacity: 1, transform: 'none' },
    ],
    420,
    delay + 310,
  )
  play(
    $('#num'),
    [
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'none' },
    ],
    360,
  )
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      const el = e.target
      observer.unobserve(el)
      if (el.matches('h2')) reveal(el)
      else if (el.matches('.card')) {
        const delay = Number(el.style.getPropertyValue('--i')) * 70
        play(
          el,
          [
            { opacity: 0, transform: 'translate3d(0,34px,0)' },
            { opacity: 1, transform: 'none' },
          ],
          620,
          delay,
        )
        play(el.querySelector('img'), [{ scale: 1.09 }, { scale: 1 }], 830, delay)
        el.querySelectorAll('.specs span').forEach((s, i) => rise(s, delay + 95 + i * 55))
      } else if (el.matches('.features article')) {
        reveal(el.querySelector('h3'))
        rise(el.querySelector('p'), 130)
      } else if (el.matches('.steps article')) rise(el, [...el.parentElement.children].indexOf(el) * 110)
      else play(el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 840)
    }
  },
  { threshold: 0.03 },
)
export function watchCards() {
  $$('.card').forEach((el) => observer.observe(el))
}
export function unwatchCards() {
  $$('.card').forEach((el) => observer.unobserve(el))
}
export function closePanel(el) {
  if (!el.open || el.dataset.closing) return
  const animation = play(
    el,
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(18px)', opacity: 0 },
    ],
    165,
  )
  if (!animation) {
    el.close()
    return
  }
  el.dataset.closing = '1'
  animation.oncancel = animation.onfinish = () => {
    delete el.dataset.closing
    el.close()
  }
}
export function initMotion() {
  $$('main h2,footer h2,.steps article,.pair>img,.archive,.features article').forEach((el) =>
    observer.observe(el),
  )
  const hero = $('.hero'),
    stripe = $('.stripes'),
    focus = $('#sprinter'),
    stage = $('.showroom')
  const articles = $$('.features article'),
    photo = $('.archive img')
  let last = -1,
    queued = false
  function frame() {
    queued = false
    if (!preference.matches) return
    const y = scrollY,
      height = innerHeight
    const bounds = focus.getBoundingClientRect()
    const image = photo.parentNode.getBoundingClientRect()
    if (y < hero.offsetHeight) {
      stripe.style.translate = -0.095 * y + 'px 0'
      $('.wall').style.transform = 'translateY(' + y * 0.12 + 'px)'
      $('.studio').style.translate = '0 ' + y * 0.055 + 'px'
    }
    if (bounds.bottom > 0 && bounds.top < height) {
      const progress = Math.min(1, Math.max(0, (height - bounds.top) / (bounds.height + height)))
      const narrow = innerWidth <= 740
      const trigger = narrow
        ? Math.max(stage.getBoundingClientRect().bottom + 55, height * 0.55)
        : height * 0.52
      const index = articles.reduce((n, a, i) => (a.getBoundingClientRect().top < trigger ? i : n), 0)
      stage.style.setProperty('--shift', (progress - 0.5) * 12 + '%')
      if (index !== last) {
        last = index
        stage.dataset.phase = index
        $('.measure span').textContent = articles[index].querySelector('h3').textContent
        articles.forEach((a, i) => a.classList.toggle('current', i === index))
        play($('.measure'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 830)
      }
    }
    if (image.top < height && image.bottom > 0 && !photo.classList.contains('portrait')) {
      photo.style.transform =
        'translateY(' + (image.top + image.height / 2 - height / 2) * 0.045 + 'px) scale(1.11)'
    }
  }
  function update() {
    if (!queued && preference.matches) {
      queued = true
      requestAnimationFrame(frame)
    }
  }
  addEventListener('scroll', update, { passive: true })
  addEventListener('resize', update)
  preference.addEventListener('change', () => {
    if (preference.matches) update()
    else {
      document.getAnimations().forEach((a) => a.cancel())
      for (const el of [stripe, $('.studio'), $('.wall'), photo]) {
        el.style.translate = ''
        el.style.transform = ''
      }
    }
  })
  update()
  $$('details summary').forEach((summary) => {
    summary.onclick = (e) => {
      if (!preference.matches) return
      e.preventDefault()
      const parent = summary.parentNode
      const start = parent.offsetHeight,
        opening = !parent.open
      parent.open = true
      const finish = opening ? parent.offsetHeight : summary.offsetHeight + 1
      const transition = play(parent, [{ height: start + 'px' }, { height: finish + 'px' }], 260)
      transition.onfinish = () => {
        parent.open = opening
      }
    }
  })
}
