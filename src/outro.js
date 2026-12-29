import gsap from 'gsap';
import { $, $$, make, clamp, part, io, seen, state, magnet } from './util.js';
import { contact, developer } from './site.js';
import { icon } from './icons.js';

/* The last shot. The iris opens on the red wall, holds while there is something to read, and closes on the eye that opened the film. */
const BLADES = 9;
export function createOutro({ lenis }) {
  const box = $('#contact'), world = $('#outroWorld'), canvas = $('#iris'), x = canvas.getContext('2d'), links = $('#links');
  const eye = make('img', { className: 'eye', src: '/media/fares.webp', width: 864, height: 1152, alt: '', loading: 'lazy' });
  world.append(eye);
  const social = (name, text, href, kind = '', what = '') => {
    const a = make('a', { href, className: `social ${kind}`, innerHTML: icon(name) });
    if (/^https/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    a.append(make('span', {}, text, ...(what ? [make('small', { innerHTML: what })] : []))); magnet(a.firstElementChild, 0.3);
    return a;
  };
  links.append(...[
    ['whatsapp', 'WhatsApp', `https://wa.me/${contact.whatsapp}`], ['phone', 'Call', `tel:${contact.phone}`], ['mail', 'Email', `mailto:${contact.email}`],
    
    // two accounts, two jobs: the work and the show on one, his own life on the other
    ['instagram', '@fareeeeees.mp4', contact.instagramWork, 'pro', 'Work and <span lang="ar">سباعيات</span>'], ['instagram', '@ffaarreesss___', contact.instagram, 'own', 'Personal'], contact.linkedin && ['linkedin', 'LinkedIn', contact.linkedin],
  ].filter(Boolean).map((l) => make('li', {}, social(...l))));

  // the credit stands apart from him, after the film is over
  // the credit is one line of type until it is pressed: the name ripples and the three ways to reach him are dealt out from behind it
  const words = `Built by ${developer.name}`, name = make('button', { type: 'button', className: 'maker', ariaLabel: words }, ...words.split(' ').map((w) => make('span', { ariaHidden: 'true' }, ...[...w].map((c) => make('i', { textContent: c })))));
  const cards = [['gmail', 'Gmail', `mailto:${developer.email}`], ['phone', 'Phone', `tel:${developer.phone}`], ['instagram', 'Instagram', developer.instagram]]
    .map(([n, t, h]) => { const a = make('a', { href: h, ariaLabel: `${developer.name}, ${t}`, innerHTML: `${icon(n)}<span>${t}</span>` }); if (/^https/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } return a; });
  const deck = make('div', { className: 'deck', id: 'deck', hidden: true }, make('div', {}, ...cards)); name.setAttribute('aria-expanded', 'false'); name.setAttribute('aria-controls', 'deck');
  $('#by').append(name, deck);
  let shown = false;
  const deal = (show) => {
    if (show === shown) return; shown = show;
    name.setAttribute('aria-expanded', show); name.classList.toggle('open', show);
    const side = matchMedia('(max-width: 820px)').matches ? 'height' : 'width', stay = () => { if (side === 'height' && shown) { lenis.resize(); lenis.scrollTo(document.documentElement.scrollHeight - innerHeight, { immediate: true, force: true }); } };
    gsap.killTweensOf([deck, ...cards]); deck.hidden = false; deck.style.width = ''; deck.style.height = '';
    if (!state.motion) { deck.hidden = !show; gsap.set(cards, { clearProps: 'all' }); return stay(); }
    if (show) {
      gsap.fromTo($$('i', name), { yPercent: 0 }, { yPercent: -45, duration: 0.18, ease: 'power2.out', stagger: 0.014, yoyo: true, repeat: 1, clearProps: 'transform' });
      gsap.fromTo(deck, { [side]: 0 }, { [side]: 'auto', duration: 0.55, ease: 'expo.out', onUpdate: stay, onComplete: () => { deck.style[side] = ''; } });
      gsap.fromTo(cards, { x: (i) => -70 - i * 60, rotation: (i) => -50 + i * 12, scale: 0.4, opacity: 0 }, { x: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.75, ease: 'back.out(1.7)', stagger: 0.09, delay: 0.1, clearProps: 'transform,opacity' });
    } else {
      gsap.to([...cards].reverse(), { x: -60, rotation: -30, scale: 0.4, opacity: 0, duration: 0.24, ease: 'power2.in', stagger: 0.05 });
      gsap.to(deck, { [side]: 0, duration: 0.4, delay: 0.16, ease: 'power3.inOut', onComplete: () => { deck.hidden = true; } });
    }
  };
  name.onclick = () => deal(!shown);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && shown) { deal(false); name.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (shown && !e.target.closest('#by')) deal(false); });

  /* the headline leans towards the pointer */
  const lines = [...document.querySelectorAll('#contact-h .l')].map((l) => { const t = l.textContent; l.textContent = ''; return [...t].map((c) => l.appendChild(make('span', { textContent: c === ' ' ? '\u00a0' : c }))); });
  const wave = lines.map((l) => l.map(() => 80));
  let on = false, cx = 0.5, inside = false, ct = 0, cur = 0, W = 0, H = 0, D = 1;
  seen(box, (v) => { on = v; });
  box.addEventListener('pointermove', (e) => { cx = e.clientX / innerWidth; inside = e.pointerType === 'mouse'; });
  box.addEventListener('pointerleave', () => { inside = false; });
  const size = () => { D = Math.min(devicePixelRatio || 1, 1.75); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); };
  new ResizeObserver(size).observe(canvas);

  function iris(r, spin) {
    x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
    const far = Math.hypot(W, H), mx = W / 2, my = H * 0.42;
    if (r > far * 0.62) return;
    const v = Array.from({ length: BLADES }, (_, i) => { const a = spin + (i / BLADES) * Math.PI * 2; return [mx + Math.cos(a) * r, my + Math.sin(a) * r]; });
    const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const heading = (i) => (r > 0.5 ? dir(v[i], v[(i + 1) % BLADES]) : [Math.cos(spin + ((i + 0.5) / BLADES) * Math.PI * 2 + Math.PI / 2), Math.sin(spin + ((i + 0.5) / BLADES) * Math.PI * 2 + Math.PI / 2)]);
    for (let i = 0; i < BLADES; i++) {
      // every blade runs on past the corner of the opening and lies under the next one
      const a = v[(i + 1) % BLADES], b = v[(i + 2) % BLADES], p = heading(i), q = heading((i + 1) % BLADES), ang = Math.atan2(a[1] - my + p[1] * 200, a[0] - mx + p[0] * 200), light = 0.5 + 0.5 * Math.cos(ang + 2.2), g = Math.round(13 + light * 17);
      x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[0] + p[0] * far * 1.4, a[1] + p[1] * far * 1.4); x.lineTo(b[0] + q[0] * far * 1.4, b[1] + q[1] * far * 1.4); x.lineTo(b[0], b[1]); x.closePath();
      x.fillStyle = `rgb(${g},${g},${g})`; x.fill(); x.strokeStyle = `rgba(242,235,221,${(0.08 + light * 0.2).toFixed(2)})`; x.lineWidth = 1.2;
      x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[0] + p[0] * far * 1.4, a[1] + p[1] * far * 1.4); x.stroke();
    }
  }
  gsap.ticker.add((t, ms) => {
    if (!on) return;
    const still = !state.motion, run = box.offsetHeight - innerHeight;
    const goal = run > 10 ? clamp((scrollY - (box.getBoundingClientRect().top + scrollY)) / run) : 0.5;
    cur += (goal - cur) * (Math.abs(goal - cur) > 0.5 ? 1 : 0.16);
    const p = still ? 0.5 : cur, open = io(part(p, 0, 0.26)), close = io(part(p, 0.62, 0.97));
    const full = Math.hypot(W, H) * 0.64, eyeR = Math.min(W * 0.36, H * 0.3);
    // it stops for a moment on the eye, then shuts for good
    const r = close > 0 ? (close < 0.72 ? full + (eyeR - full) * (close / 0.72) : eyeR * (1 - io(part(close, 0.8, 1)))) : full * (0.07 + 0.93 * open);
    iris(still ? 1e9 : r, (1 - open) * 1.5 - close * 1.9);
    world.style.setProperty('--say', Math.min(part(p, 0.12, 0.3), 1 - part(p, 0.74, 0.82)));
    const rise = io(part(p, 0.56, 0.8)); eye.style.visibility = rise ? 'visible' : 'hidden'; eye.style.transform = `translate(-56%,${(-52 + (1 - rise) * 76).toFixed(2)}%) scale(${(1 + 0.3 * close).toFixed(3)})`;
    box.classList.toggle('shut', p > 0.79); links.style.setProperty('--in', part(p, 0.2, 0.32));
    if (state.motion || inside) {
      ct += ms / 1000;
      lines.forEach((l, k) => {
        const at = inside ? cx : 0.5 + Math.sin(ct * 0.7 + k * 1.4) * 0.55, spread = 0.13;
        const g = l.map((_, i) => Math.exp(-(((i + 0.5) / l.length - at) ** 2) / (2 * spread * spread))), sum = g.reduce((a, b) => a + b, 0) || 1;
        // the widths always add up to the same line length, so nothing around it moves
        l.forEach((s, i) => { const want = Math.min(125, 62 + (g[i] / Math.max(sum, 1.2)) * l.length * 17); wave[k][i] += (want - wave[k][i]) * 0.12; s.style.fontStretch = `${wave[k][i].toFixed(1)}%`; });
      });
    }
  });
}
