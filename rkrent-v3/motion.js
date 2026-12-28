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

export function switchVehicle(html, step) {
  const car = $('#car')
  // The vehicle, its contact points and the floor shadow move as one SVG.
  // Reuse the outgoing frame so its transform does not jump during a swipe.
  const old = car.firstElementChild
  let leaving
  old?.nextElementSibling?.remove()
  if (old && preference.matches && !old.style.visibility) {
    const { transform, opacity } = getComputedStyle(old)
    old.getAnimations().forEach((a) => a.cancel())
    old.setAttribute('aria-hidden', 'true')
    leaving = play(
      old,
      [
        { transform, opacity },
        { transform: 'translateX(' + (step > 0 ? 24 : -5) + '%) scale(1.025)', opacity: 0 },
      ],
      230,
      0,
      'cubic-bezier(.5,0,.8,.55)',
    )
    leaving.oncancel = leaving.onfinish = () => old.remove()
  } else old?.remove()
  car.insertAdjacentHTML('afterbegin', html)
  const model = car.firstElementChild
  model.style.visibility = 'hidden'
  // On a cold cache, wait for the photo before revealing its shadow.
  async function drive() {
    if (leaving) await leaving.finished.catch(() => {})
    if (car.firstElementChild !== model) return
    model.style.visibility = ''
    play(
      model,
      [
        {
          transform: 'perspective(1400px) translate3d(' + (step < 0 ? 19 : -12) + '%,-2%,-235px)',
          opacity: 0,
        },
        { opacity: 1, offset: 0.34 },
        { transform: 'perspective(1400px) translate3d(0,0,0)', opacity: 1 },
      ],
      step ? 680 : 1020,
      step ? 0 : 240,
      'cubic-bezier(.18,.67,.21,1)',
    )
  }
  model.querySelector('image').addEventListener('load', drive, { once: true })
}
export function instruments(step) {
  const delay = step ? 215 : 680
  if (step) play($('.stripes'), [
    { translate: '0 0' }, { translate: (step > 0 ? '7%' : '-7%') + ' 0', offset: .36 },
    { translate: '0 0' }
  ], 810, 0, 'cubic-bezier(.36,0,.2,1)')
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
        play(el, [
          { opacity: 0.15, translate: '0 10px' },
          { opacity: 1, translate: '0 0' },
        ], 760, innerWidth < 760 ? 0 : Number(el.style.getPropertyValue('--i')) * 40,
        'cubic-bezier(.25,.55,.35,1)')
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
export function closePanel(el, right = false) {
  if (!el.open || el.dataset.closing) return
  const animation = play(
    el,
    [
      { transform: 'none', opacity: 1 },
      { transform: right ? 'translateX(65%)' : 'translateY(18px)', opacity: 0 },
    ],
    right ? 230 : 165,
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
  $$('main h2,footer h2,.steps article,.pair>img,.archive').forEach((el) =>
    observer.observe(el),
  )
  const hero = $('.hero'),
    stripe = $('.stripes'),
    photo = $('.archive img')
  let queued = false
  function frame() {
    queued = false
    if (!preference.matches) return
    const y = scrollY,
      height = innerHeight
    const image = photo.parentNode.getBoundingClientRect()
    if (y < hero.offsetHeight) {
      stripe.style.translate = -0.095 * y + 'px 0'
      $('.wall').style.transform = 'translateY(' + y * 0.12 + 'px)'
      $('.studio').style.translate = '0 ' + y * 0.055 + 'px'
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
