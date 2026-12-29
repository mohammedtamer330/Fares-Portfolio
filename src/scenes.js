import gsap from 'gsap';
import { $, $$, make, seen, state, reel, clip, still } from './util.js';

/* Strips of film from behind the scenes. They run by themselves, follow a drag either way, and wait while someone is looking. */
const RINGS = {
  tall: '<svg class="ring" viewBox="0 0 100 178" aria-hidden="true"><path pathLength="1" d="M26 18C50 2 88 14 95 58c7 46-6 102-44 108C14 171 2 128 5 84 8 44 30 12 72 16"/></svg>',
  wide: '<svg class="ring" viewBox="0 0 178 100" aria-hidden="true"><path pathLength="1" d="M34 14C70 2 150 2 170 34c14 28-22 56-84 60C30 97 2 76 6 48 10 22 52 8 112 12"/></svg>',
};
const kindOf = (v) => (/سباعيات|seba/i.test(v.folder) ? 'Sebaeyat' : v.folder || '');

export function createScenes({ lenis, player }) {
  const strips = $('#strips'), kinds = $('#kinds');
  let films = [], all = [], shown = [], kind = '', on = false, tick = 0;
  const label = (v) => ({ ...v, label: 'Behind the scenes' });

  function build(items) {
    all = items;
    $('#scenes').hidden = !all.length;
    $$('a[href="#scenes"]').forEach((a) => { a.hidden = !all.length; });
    // categories come from the folders in Drive, and only show once two of them have something to say
    const names = [...new Set(all.map(kindOf).filter(Boolean))].filter((n) => all.filter((v) => kindOf(v) === n).length > 2);
    kinds.hidden = names.length < 2; if (kinds.hidden) kind = '';
    kinds.replaceChildren(...['', ...names].map((n) => { const b = make('button', { type: 'button', ariaPressed: String(n === kind), textContent: n || 'All' }); b.onclick = () => { kind = n; $$('button', kinds).forEach((x) => x.setAttribute('aria-pressed', x === b)); lay(); }; return b; }));
    lay();
  }
  function lay() {
    shown = all.filter((v) => !kind || kindOf(v) === kind);
    if (!shown.length) { strips.replaceChildren(); films = []; return; }
    const rows = Math.min(3, Math.ceil(shown.length / 3));
    films = Array.from({ length: rows }, (_, r) => {
      const items = shown.filter((_, i) => i % rows === r), film = make('div', { className: 'film' });
      const one = () => items.map((v, i) => {
        const f = make('button', { type: 'button', ariaLabel: v.type === 'image' ? 'Open a photo from behind the scenes' : `Play a clip from behind the scenes, ${v.dur ? `${v.dur} seconds` : 'new'}` }), n = shown.indexOf(v);
        const img = still(v.poster, { draggable: false });
        // a new upload has no known shape until its picture arrives
        if (!v.ratio) img.addEventListener('load', () => { v.ratio = img.naturalWidth / img.naturalHeight; sizeAll(); }, { once: true });
        f.append(img); f.style.setProperty('--ratio', v.ratio || 0.5625); f.item = v;
        if ((i + r) % 4 === 1) f.insertAdjacentHTML('beforeend', (v.ratio || 0.5625) < 1 ? RINGS.tall : RINGS.wide);
        f.append(make('small', { textContent: `${n + 1}A` }));
        return f;
      });
      film.append(...one());
      return { strip: make('div', { className: 'strip' }, film), film, one, items, x: 0, v: 0, go: 1, dir: r % 2 ? 1 : -1, w: 1, now: null, held: false, over: false };
    });
    strips.replaceChildren(...films.map((f) => f.strip));
    films.forEach((f) => { size(f); drag(f); });
    $$('.ring', strips).forEach((r) => seen(r, (v) => r.classList.toggle('drawn', v)));
  }
  let pending;
  const sizeAll = () => { clearTimeout(pending); pending = setTimeout(() => films.forEach(size), 60); };
  function size(f) {
    // enough copies to cover the screen twice, so the strip never ends. Copies are for the eye only.
    const n = f.items.length;
    [...f.film.children].slice(n).forEach((c) => c.remove());
    [...f.film.children].forEach((c) => c.style.setProperty('--ratio', c.item.ratio || 0.5625));
    f.now = null;
    const last = f.film.lastElementChild; f.w = last.offsetLeft + last.offsetWidth + 9 || 1;
    for (let i = 0, copies = Math.ceil(innerWidth / f.w) + 1; i < copies; i++) f.film.append(...f.one().map((c) => { c.tabIndex = -1; c.ariaHidden = 'true'; return c; }));
  }
  function drag(f) {
    let down = null, moved = 0;
    f.strip.addEventListener('pointerdown', (e) => { down = { x: e.clientX, last: e.clientX, at: performance.now() }; moved = 0; f.v = 0; f.held = true; });
    f.strip.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - down.last; down.last = e.clientX; moved = Math.max(moved, Math.abs(e.clientX - down.x));
      if (moved > 5) { if (!f.strip.hasPointerCapture(e.pointerId)) f.strip.setPointerCapture(e.pointerId); f.x += dx; f.v = f.v * 0.4 + dx * 0.6; f.strip.classList.add('drag'); }
    });
    const up = () => { if (!down) return; down = null; f.held = false; f.strip.classList.remove('drag'); if (f.v) f.dir = Math.sign(f.v) || f.dir; };
    f.strip.addEventListener('pointerup', up); f.strip.addEventListener('pointercancel', up);
    f.strip.addEventListener('click', (e) => { const b = document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest?.('.film button')).find(Boolean) ?? e.target.closest('button') ?? [...f.film.children].find((c) => { const r = c.getBoundingClientRect(); return e.clientX > r.left - 6 && e.clientX < r.right + 6; }); if (b && moved < 6) player.start(shown.map(label), b.item.id, b); });
    f.strip.addEventListener('pointerover', (e) => { f.over = e.pointerType === 'mouse' && !!e.target.closest('button'); });
    f.strip.addEventListener('pointerleave', () => { f.over = false; });
    f.strip.addEventListener('focusin', (e) => { const b = e.target.closest('button'); if (b?.matches(':focus-visible')) { f.over = true; const r = b.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth) f.x -= r.left - innerWidth / 2 + r.width / 2; f.film.parentElement.scrollLeft = 0; } });
    f.strip.addEventListener('focusout', () => { f.over = false; });
  }
  seen(strips, (v) => { on = v; if (!v) films.forEach((f) => f.now?.querySelector('video')?.pause()); });
  gsap.ticker.add((t, ms) => {
    if (!on || player.open) return;
    for (const f of films) {
      f.go += ((f.over || f.held ? 0 : 1) - f.go) * 0.07; // it slows down to be looked at, and picks up again
      if (!f.held) { f.x += (state.motion ? (f.dir * 28 * f.go * ms) / 1000 + lenis.velocity * f.dir * 0.5 * f.go : 0) + f.v; f.v *= 0.95; if (Math.abs(f.v) < 0.05) f.v = 0; }
      f.film.style.transform = `translate3d(${(((f.x % f.w) - f.w) % f.w).toFixed(1)}px,0,0)`;
    }
    if (t - tick < 1.4) return;
    tick = t;
    // the frame nearest the middle of each strip comes alive, one per strip and a single one on phones
    films.forEach((f, i) => {
      const b = f.strip.getBoundingClientRect(), up = b.bottom > 80 && b.top < innerHeight - 80 && state.motion && (innerWidth > 820 || i === Math.floor(t / 5) % films.length);
      let best = null, d = 1e9;
      if (up) for (const c of f.film.children) { const r = c.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - innerWidth * (0.35 + 0.15 * i)); if (x < d && c.item.loop) { d = x; best = c; } }
      if (f.now && f.now !== best) { const v = f.now.querySelector('video'); v?.classList.remove('on'); setTimeout(() => { v?.pause(); v?.removeAttribute('src'); v?.load(); v?.remove(); }, 400); }
      f.now = best;
      if (best && !best.querySelector('video')) { const v = reel(); best.append(v); clip(v, best.item.loop); }
    });
  });
  return { build, size: sizeAll, group: () => all.map(label) };
}
