import gsap from 'gsap';
import { $, make, clamp, part, io, seen, state, magnet } from './util.js';
import { contact, developer } from './site.js';
import { icon } from './icons.js';

/* The last shot. The iris opens on the red wall, holds while there is something to read, and closes on the eye that opened the film. */
const BLADES = 9;
export function createOutro({ lenis }) {
  const box = $('#contact'), world = $('#outroWorld'), canvas = $('#iris'), x = canvas.getContext('2d'), links = $('#links');
  const eye = make('img', { className: 'eye', src: '/media/fares.webp', width: 864, height: 1152, alt: '', loading: 'lazy' });
  world.append(eye);
  const social = (name, text, href) => {
    const a = make('a', { href, className: 'social', innerHTML: icon(name) });
    if (/^https/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    a.append(make('span', { textContent: text })); magnet(a.firstElementChild, 0.3);
    return a;
  };
  links.append(...[
    ['whatsapp', 'WhatsApp', `https://wa.me/${contact.whatsapp}`], ['phone', 'Call', `tel:${contact.phone}`], ['mail', 'Email', `mailto:${contact.email}`],
    ['instagram', '@fareeeeees.mp4', contact.instagramWork], ['instagram', '@ffaarreesss___', contact.instagram], contact.linkedin && ['linkedin', 'LinkedIn', contact.linkedin],
  ].filter(Boolean).map((l) => make('li', {}, social(...l))));

  // the credit stands apart from him, after the film is over
  $('#by').append(make('p', { textContent: `Built by ${developer.name}` }), ...[
    ['gmail', 'Gmail', `mailto:${developer.email}`], ['phone', 'Phone', `tel:${developer.phone}`], ['instagram', 'Instagram', developer.instagram],
  ].map(([n, t, h]) => { const a = make('a', { href: h, title: t, ariaLabel: `${developer.name}, ${t}`, innerHTML: icon(n) }); if (/^https/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } return a; }));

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
