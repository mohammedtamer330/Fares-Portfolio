import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, make, clamp, part, out, hover, seen, state, still, magnet } from './util.js';
import { contact, crowd } from './site.js';
import { card, touchWall } from './work.js';

const NS = 'http://www.w3.org/2000/svg';
const day = (iso) => (iso ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`)) : '');
const facts = (e) => [day(e.date), e.minutes ? `${e.minutes} minutes` : ''].filter(Boolean);

export function createShow({ lenis, player }) {
  /* the title arrives in slabs */
  const word = $('#show-h span'), title = $('#show-h');
  title.setAttribute('aria-label', 'سباعيات'); word.setAttribute('aria-hidden', 'true');
  const slabs = Array.from({ length: 6 }, (_, i) => { const s = word.cloneNode(true); s.className = 'slab'; s.style.setProperty('--b', i); return s; });
  title.append(...slabs);
  ScrollTrigger.create({ trigger: '#showStage', start: 'top 95%', end: 'top 12%', scrub: true, onUpdate: ({ progress: p }) => slabs.forEach((s, i) => { s.style.transform = `translate3d(${((i % 2 ? 1 : -1) * (1 - out(part(p, i * 0.05, 0.75 + i * 0.05))) * 62).toFixed(2)}%,0,0)`; }) });

  /* the people of the show, cut out with scissors, and a microphone that wants a word with each of them */
  const stage = $('#showStage'), box = $('#crowd'), mic = $('#mic');
  const pals = crowd.map((c, i) => {
    const el = make('a', { className: `pal is-${c.file}`, draggable: false }, make('img', { src: `/media/show/${c.file}.webp`, width: c.w, height: c.h, alt: '', loading: 'lazy', draggable: false }), make('span', { className: 'bubble', lang: 'ar', dir: 'rtl' }));
    return { ...c, el, bubble: el.lastElementChild, pop: 0, hot: 0, seed: i * 1.9 };
  });
  box.append(...pals.map((p) => p.el));
  gsap.fromTo(pals.map((p) => p.el.firstElementChild), { yPercent: 108, rotation: (i) => (i % 2 ? 14 : -14) }, { yPercent: 0, rotation: 0, duration: 0.9, stagger: 0.09, ease: 'back.out(1.3)', scrollTrigger: { trigger: box, start: 'top 82%', toggleActions: 'play none none reverse' } });
  mic.innerHTML = `<path class="cable"/><g class="head"><rect x="-13" y="-6" width="26" height="86" rx="9" fill="#151515"/><rect x="-13" y="22" width="26" height="5" fill="#f2ebdd"/><path d="M-44 80h88v58h-88z" fill="#d52b35"/><path d="M-44 80h88v58h-88z" fill="none" stroke="#f2ebdd" stroke-width="5"/><text x="0" y="119" text-anchor="middle" direction="rtl">سباعيات</text><rect x="-20" y="138" width="40" height="13" fill="#f2ebdd"/><path d="M-37 186c0-25 16-37 37-37s37 12 37 37-16 40-37 40-37-15-37-40z" fill="#151515"/><g stroke="#f2ebdd" stroke-width="1.6" opacity=".34" fill="none"><path d="M-36 178c22 12 50 12 72 0M-36 194c22 12 50 12 72 0M-26 160c16 8 36 8 52 0M-27 212c16 8 38 8 54 0M-18 152c-10 22-10 48 0 70M18 152c10 22 10 48 0 70M0 149v77"/></g></g>`;
  const cable = $('.cable', mic), head = $('.head', mic);
  const m = { x: 0, y: -200, vx: 0, vy: 0, a: 0 }, want = { x: 0, y: 0, by: 'self', until: 0 };
  let on = false, W = 1, H = 1, S = 1, turnOf = 0, nextAt = 0, hot = null;
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; S = clamp(W / 1250, 0.5, 1.15); mic.setAttribute('viewBox', `0 0 ${W} ${H}`); };
  new ResizeObserver(size).observe(stage);
  const at = (e) => { const b = stage.getBoundingClientRect(); want.x = e.clientX - b.left; want.y = e.clientY - b.top - 170 * S; want.by = 'you'; want.until = gsap.ticker.time + 3; };
  stage.addEventListener('pointermove', at); stage.addEventListener('pointerdown', at);
  stage.addEventListener('pointerleave', () => { want.until = 0; });
  seen(stage, (v) => { on = v; if (v) size(); });
  const spot = (p) => { const b = p.el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: b.left - s.left + b.width / 2, y: b.top - s.top, w: b.width, h: b.height }; };
  gsap.ticker.add((t, ms) => {
    if (!on || !state.motion && want.by !== 'you') { if (on && !state.motion) draw(W * 0.5, H * 0.08); return; }
    const dt = Math.min(0.033, ms / 1000), visible = pals.filter((p) => p.el.offsetWidth);
    if (t > want.until) {
      want.by = 'self';
      if (t > nextAt) { nextAt = t + 2.6; turnOf = (turnOf + 1 + Math.floor(Math.random() * Math.max(1, visible.length - 1))) % Math.max(1, visible.length); }
      const p = visible[turnOf % Math.max(1, visible.length)];
      if (p) { const s = spot(p); want.x = s.x + Math.sin(t * 1.3) * 12; want.y = Math.max(H * 0.04, s.y - 205 * S) + Math.sin(t * 2.1) * 6; }
    }
    // a weight on a spring: it overshoots, swings, and settles
    const stiff = want.by === 'you' ? 70 : 22, damp = want.by === 'you' ? 9 : 4.4;
    m.vx += ((want.x - m.x) * stiff - m.vx * damp) * dt; m.vy += ((want.y - m.y) * stiff - m.vy * damp) * dt;
    m.x += m.vx * dt; m.y += m.vy * dt; m.a += (clamp(m.vx * -0.05, -48, 48) - m.a) * 0.14;
    draw(m.x, m.y, m.a, t);
    const tip = { x: m.x - Math.sin((m.a * Math.PI) / 180) * 200 * S, y: m.y + Math.cos((m.a * Math.PI) / 180) * 200 * S };
    let best = null, d = 1e9;
    for (const p of visible) { const s = spot(p), dx = Math.max(0, Math.abs(tip.x - s.x) - s.w * 0.3), dy = Math.max(0, s.y - tip.y, tip.y - s.y - s.h), n = Math.hypot(dx, dy); if (n < d) { d = n; best = p; } }
    const now = d < 60 * S ? best : null;
    if (now !== hot) { hot?.el.classList.remove('hot'); hot = now; if (hot) { // the bubble stays inside the stage, whoever is talking
      hot.bubble.style.setProperty('--bx', '0px'); const s = spot(hot), half = hot.bubble.offsetWidth / 2 + 10; hot.bubble.style.setProperty('--bx', `${(clamp(s.x, half, W - half) - s.x).toFixed(0)}px`); hot.el.classList.add('hot'); } }
    for (const p of pals) { p.hot += ((p === hot ? 1 : 0) - p.hot) * 0.14; p.el.style.transform = `translate3d(0,${(-p.hot * 4 + Math.sin(t * 1.1 + p.seed) * 0.6).toFixed(2)}%,0) rotate(${(Math.sin(t * 0.8 + p.seed) * 0.8 + p.hot * Math.sin(t * 11) * 1.6).toFixed(2)}deg) scale(${(1 + p.hot * 0.06).toFixed(3)})`; }
  });
  function draw(x, y, a = 0) {
    const ax = W * 0.5;
    cable.setAttribute('d', `M${ax} -20Q${(ax + x) / 2 + (x - ax) * 0.12} ${y * 0.72 - 20} ${x} ${y}`);
    head.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)}) scale(${S.toFixed(3)})`);
  }

  /* ticker tape */
  const tape = $('.show-tape > div'); let tapeX = 0, tapeOn = false;
  seen($('.show-tape'), (v) => { tapeOn = v; });
  gsap.ticker.add((t, ms) => { if (!tapeOn) return; tapeX += ((state.motion ? 60 : 0) * ms) / 1000 + (state.motion ? lenis.velocity * 0.9 : 0); const w = tape.firstElementChild?.offsetWidth || 1; tape.style.transform = `translate3d(${(((tapeX % w) + w) % w).toFixed(1)}px,0,0)`; });

  $('#showLink').href = contact.instagramWork;
  if (state.motion) {
    gsap.fromTo('#showPhoto', { clipPath: 'inset(0% 46% 0% 46%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', scrollTrigger: { trigger: '#showPhoto', start: 'top 92%', end: 'top 35%', scrub: 0.5 } });
    gsap.fromTo('#showPhoto img', { scale: 1.3 }, { scale: 1.03, ease: 'none', scrollTrigger: { trigger: '#showPhoto', start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
  }

  /* the newest episode, then the archive */
  const latest = $('#latest'), list = $('#episodes'), SHOW = 8;
  const cover = (e, eager) => make('span', { className: e.cover ? 'cover' : 'cover bare' }, ...(e.cover ? [still(e.cover, { width: 720, height: 900, ...(eager ? { loading: 'eager' } : {}) })] : []));
  const link = (e, ...kids) => make('a', { href: e.url, target: '_blank', rel: 'noopener', ariaLabel: `Watch ${e.title}${e.part ? `, ${e.part}` : ''} on Instagram` }, ...kids);
  function build(episodes, extra) {
    const first = episodes.find((e) => e.featured) ?? episodes[0], rest = episodes.filter((e) => e !== first);
    latest.hidden = !first; $('#archive').hidden = !rest.length;
    if (first) {
      const a = link(first, cover(first), make('span', { className: 'play', ariaHidden: 'true' }));
      const go = link(first, 'Watch the episode'); go.className = 'btn';
      latest.replaceChildren(make('div', { className: 'latest-pic' }, a), make('div', { className: 'latest-text' },
        make('p', { className: 'latest-tag', textContent: first === episodes[0] ? 'Latest episode' : 'Featured episode' }),
        make('h3', { textContent: first.title, lang: 'ar', dir: 'auto', style: `--fit:${Math.max(0.5, Math.min(1, 10 / first.title.length)).toFixed(2)}` }),
        make('p', { className: 'latest-facts', textContent: [first.part, ...facts(first)].filter(Boolean).join(', ') }), go));
      magnet(go, 0.18);
    }
    list.replaceChildren(...rest.map((e, i) => {
      const [when, long] = [day(e.date), e.minutes ? `${e.minutes} min` : ''];
      const li = make('li', { hidden: i >= SHOW }, link(e, cover(e), make('b', { textContent: e.title, lang: 'ar' }), make('span', { className: 'meta', dir: 'ltr' }, ...[e.part, when, long].filter(Boolean).map((x) => make('span', { textContent: x }))), make('span', { className: 'cta', dir: 'ltr', textContent: 'Watch' })));
      if (state.motion) gsap.from(li, { xPercent: i % 2 ? 8 : -8, opacity: 0, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: li, start: 'top 96%' } });
      return li;
    }));
    $('#archive .more')?.remove();
    if (rest.length > SHOW) {
      const b = make('button', { type: 'button', className: 'btn dark more', textContent: `Show all ${rest.length}` });
      b.onclick = () => { [...list.children].forEach((li) => { li.hidden = false; }); b.remove(); ScrollTrigger.refresh(); };
      $('#archive').append(b);
    }
    tape.replaceChildren(...Array.from({ length: 4 }, () => make('span', { textContent: `سباعيات  ${episodes.slice(0, 12).map((e) => e.title).join('  ')}  ` })));
    for (const p of pals) {
      const e = p.episode && episodes.find((x) => x.code === p.episode);
      p.bubble.textContent = e ? e.title : p.file === 'host' ? 'اتفضل اقعد' : 'مين اللي بيصور؟';
      if (e) { p.el.href = e.url; p.el.target = '_blank'; p.el.rel = 'noopener'; p.el.ariaLabel = `Watch ${e.title} on Instagram`; } else { p.el.removeAttribute('href'); p.el.ariaHidden = 'true'; }
    }
    $('#showExtra').hidden = !extra.length;
    const films = extra.filter((x) => x.type !== 'image' || x.src);
    $('#showWall').replaceChildren(...extra.map((v) => card(v, () => films, player)));
  }
  touchWall($('#showWall'));
  // the cover leans towards the pointer
  if (hover) {
    const rx = gsap.quickTo(latest, '--rx', { duration: 0.6, ease: 'power3' }), ry = gsap.quickTo(latest, '--ry', { duration: 0.6, ease: 'power3' });
    latest.addEventListener('pointermove', (e) => { if (!state.motion) return; const b = latest.getBoundingClientRect(); ry(((e.clientX - b.left) / b.width - 0.5) * 16); rx(((e.clientY - b.top) / b.height - 0.5) * -12); });
    latest.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
  return { build };
}
