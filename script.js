/* Rahtikeisarit Oy – progressive enhancement; the site stays usable without this file. */
(() => {
  const $ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.getElementById('nav');
  const menu = document.getElementById('menu');
  const burger = document.querySelector('.burger');
  const bar = document.getElementById('bar');
  const hero = document.querySelector('.hero');

  $('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });

  /* Header state and scroll progress: one passive, rAF-throttled listener */
  let max = 1, queued = false;
  const measure = () => { max = Math.max(document.documentElement.scrollHeight - innerHeight, 1); };
  const paint = () => {
    queued = false;
    nav.classList.toggle('solid', scrollY > 40 || nav.hasAttribute('data-solid'));
    bar.style.transform = 'scaleX(' + Math.min(scrollY / max, 1) + ')';
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  measure(); paint();

  /* Mobile menu */
  const setMenu = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });

  /* Hero: the truck drives in once the first time the hero is visible; background zoom pauses while off screen */
  if (hero) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        hero.classList.toggle('is-off', !e.isIntersecting);
        if (e.isIntersecting && e.intersectionRatio >= .3 && !reduce) hero.classList.add('go');
      }, { threshold: [0, .3] }).observe(hero);
    } else if (!reduce) hero.classList.add('go');
  }

  /* Scroll reveal (opacity only) and number counters */
  const counters = $('[data-n]');
  const count = el => {
    const end = +el.dataset.n, start = end > 100 ? end - 60 : 0, t0 = performance.now();
    const step = now => {
      const p = Math.min((now - t0) / 1200, 1);
      el.textContent = Math.round(start + (end - start) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (!reduce && 'IntersectionObserver' in window) {
    counters.forEach(el => { el.textContent = el.dataset.n > 100 ? el.dataset.n - 60 : 0; });
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add('in');
      const n = e.target.querySelector('[data-n]');
      if (n) count(n);
    }), { threshold: .15 });
    $('.card,.gal figure,.why>div,.vc,details,.stats>div,.sec h2,.sub,.eyebrow,.c-grid>*,.about>*,.rk-head,.rkcats li,.rk-in>*,.lic>div').forEach(el => {
      el.classList.add('rv');
      el.style.setProperty('--d', Math.min([...el.parentElement.children].indexOf(el), 6) * .13 + 's');
      io.observe(el);
    });
  }

  /* Forms: validated natively, sent to Formspree as JSON, inline success and error messages */
  $('form.form').forEach(form => {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const btn = form.querySelector('button');
      form.querySelector('.err')?.remove();
      btn.disabled = true;
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 15000);
      try {
        const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, signal: ctl.signal });
        if (!r.ok) throw new Error(r.status);
        const ok = document.createElement('p');
        ok.className = 'ok'; ok.tabIndex = -1; ok.setAttribute('role', 'status');
        ok.textContent = form.dataset.ok;
        form.replaceWith(ok); ok.focus();
      } catch (_) {
        const err = document.createElement('p');
        err.className = 'err'; err.setAttribute('role', 'alert');
        err.textContent = 'Lähetys epäonnistui. Yritä hetken kuluttua uudelleen tai soita 040 567 4583.';
        btn.before(err); btn.disabled = false;
      } finally { clearTimeout(timer); }
    });
  });
})();
