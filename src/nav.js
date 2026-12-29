import gsap from 'gsap';
import { $, $$, make, clamp, part, letters, root, state } from './util.js';
import { contact } from './site.js';
import { icon } from './icons.js';

export function createNav({ lenis }) {
  /* ---------- getting there: a short glide when it is near, a cut when it is far ---------- */
  const cutter = $('#cutter'), blades = $$('i', cutter);
  let cutting = false;
  const spot = (el) => { const b = el.getBoundingClientRect(), top = b.top + scrollY; return Math.max(0, Math.round(el.id === 'contact' && b.height > innerHeight * 1.5 ? top + (b.height - innerHeight) * 0.42 : top)); };
  function go(target) {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el || cutting) return;
    const y = spot(el), far = Math.abs(y - scrollY) > innerHeight * 2.2;
    const land = () => { lenis.scrollTo(y, { immediate: true, force: true }); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); };
    if (!state.motion) return land();
    if (!far) return lenis.scrollTo(y, { duration: 0.9, easing: (x) => 1 - (1 - x) ** 4 });
    cutting = true; cutter.classList.add('on');
    gsap.timeline({ onComplete: () => { cutting = false; cutter.classList.remove('on'); } })
      .fromTo(blades, { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, duration: 0.2, stagger: 0.018, ease: 'power3.in' })
      .add(land)
      .to({}, { duration: 0.05 })
      .set(blades, { transformOrigin: '50% 100%' })
      .to(blades, { scaleY: 0, duration: 0.3, stagger: 0.018, ease: 'power3.out' });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hash.length < 2) return;
    e.preventDefault(); closeMenu(); go(a.hash);
  });

  /* ---------- the menu on small screens ---------- */
  const menu = $('#menu'), btn = $('#menuBtn'), rest = $$('main, footer, .scale');
  menu.append(make('div', { className: 'menu-links' }, ...[['whatsapp', 'WhatsApp', `https://wa.me/${contact.whatsapp}`], ['phone', 'Call', `tel:${contact.phone}`], ['mail', 'Email', `mailto:${contact.email}`], ['instagram', 'Instagram', contact.instagramWork]].map(([n, t, h]) => { const a = make('a', { href: h, ariaLabel: t, innerHTML: icon(n) }); if (/^https/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } return a; })));
  function openMenu() {
    menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); btn.firstElementChild.textContent = 'Close'; root.classList.add('menu-open'); lenis.stop(); rest.forEach((n) => { n.inert = true; });
    const b = btn.getBoundingClientRect(), o = `${b.left + b.width / 2}px ${b.top + b.height / 2}px`;
    if (state.motion) { gsap.fromTo(menu, { clipPath: `circle(0px at ${o})` }, { clipPath: `circle(150vmax at ${o})`, duration: 0.7, ease: 'power3.inOut' }); gsap.fromTo('.menu nav a', { xPercent: -12, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.5, stagger: 0.045, delay: 0.22, ease: 'expo.out' }); }
  }
  function closeMenu() {
    if (menu.hidden || btn.getAttribute('aria-expanded') === 'false') return;
    btn.setAttribute('aria-expanded', 'false'); btn.firstElementChild.textContent = 'Menu'; root.classList.remove('menu-open'); lenis.start(); rest.forEach((n) => { n.inert = false; });
    const b = btn.getBoundingClientRect(), o = `${b.left + b.width / 2}px ${b.top + b.height / 2}px`;
    if (state.motion) gsap.to(menu, { clipPath: `circle(0px at ${o})`, duration: 0.4, ease: 'power3.in', onComplete: () => { menu.hidden = true; } }); else menu.hidden = true;
  }
  btn.onclick = () => (btn.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu());
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  // on a small screen the motion switch lives in the menu, so the header has only a name and a way in
  const wide = matchMedia('(min-width: 901px)'), motion = $('#motion'), seat = () => (wide.matches ? btn.before(motion) : menu.lastElementChild.before(motion));
  seat(); wide.addEventListener('change', () => { closeMenu(); seat(); });

  /* ---------- the focus scale: a lens barrel at the bottom edge that turns as you scroll ---------- */
  const scale = $('#scale'), ticks = $('#ticks'), links = $$('.top nav a, .menu nav a');
  const stops = [['#meet', 'Both sides'], ['#line', 'About'], ['#work', 'Work'], ['#turn', 'Flip'], ['#show', 'سباعيات'], ['#scenes', 'Behind the scenes'], ['#skills', 'Skills'], ['#path', 'Path'], ['#cv', 'CV'], ['#contact', 'Contact']];
  const STEP = 140;
  ticks.style.width = `${(stops.length - 1) * STEP + 1}px`;
  ticks.append(...stops.map(([id, name], i) => { const b = make('button', { type: 'button', lang: letters.test(name) ? 'ar' : 'en' }, make('span', { textContent: name })); b.style.left = `${i * STEP}px`; b.dataset.to = id; b.addEventListener('click', (e) => { if (e.detail === 0) go(id); }); return b; }));
  let marks = [], pos = 0, grabbed = null, now = -1;
  const measure = () => { marks = stops.map(([id]) => { const el = $(id); return el && !el.hidden ? el.getBoundingClientRect().top + scrollY : null; }); marks.forEach((m, i) => { if (m == null) marks[i] = marks[i + 1] ?? marks[i - 1]; }); };
  const posAt = (y) => { let i = 0; while (i < marks.length - 1 && y >= marks[i + 1]) i++; const end = marks[i + 1] ?? document.documentElement.scrollHeight; return Math.min(stops.length - 1, i + (i < marks.length - 1 ? part(y, marks[i], end) : 0)); };
  const yAt = (p) => { const i = clamp(Math.floor(p), 0, marks.length - 2); return marks[i] + (marks[i + 1] - marks[i]) * clamp(p - i); };
  gsap.ticker.add(() => {
    if (!marks.length) return;
    const goal = scrollY < 10 ? 0 : posAt(scrollY + innerHeight * 0.4);
    pos += ((grabbed ? grabbed.pos : goal) - pos) * 0.18;
    ticks.style.transform = `translate3d(${(-pos * STEP).toFixed(1)}px,0,0)`; ticks.style.setProperty('--done', `${(pos * STEP).toFixed(1)}px`);
    const at = Math.floor((grabbed ? grabbed.pos : goal) + 0.03);
    if (at !== now) { now = at; [...ticks.children].forEach((b, i) => { b.classList.toggle('on', i === at); b.toggleAttribute('aria-current', i === at); }); links.forEach((a) => a.toggleAttribute('aria-current', a.hash === stops[at]?.[0])); }
  });
  scale.addEventListener('pointerdown', (e) => { grabbed = { x: e.clientX, from: pos, pos, moved: 0 }; scale.setPointerCapture(e.pointerId); scale.classList.add('held'); });
  scale.addEventListener('pointermove', (e) => {
    if (!grabbed) return;
    grabbed.moved = Math.max(grabbed.moved, Math.abs(e.clientX - grabbed.x));
    if (grabbed.moved < 6) return;
    grabbed.pos = clamp(grabbed.from - (e.clientX - grabbed.x) / STEP, 0, stops.length - 1);
    lenis.scrollTo(Math.max(0, yAt(grabbed.pos)), { immediate: true });
  });
  const drop = (e) => {
    if (!grabbed) return;
    const tap = grabbed.moved < 6; grabbed = null; scale.classList.remove('held');
    if (tap && e.type === 'pointerup') { const b = document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest?.('[data-to]')).find(Boolean); if (b) go(b.dataset.to); }
  };
  scale.addEventListener('pointerup', drop); scale.addEventListener('pointercancel', drop);

  const head = $('.top');
  lenis.on('scroll', ({ direction }) => {
    head.classList.toggle('solid', scrollY > innerHeight * 0.9);
    if (scrollY < innerHeight) head.classList.remove('away'); else if (direction && !cutting) head.classList.toggle('away', direction > 0);
  });
  return { go, measure };
}
