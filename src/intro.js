// The opening: his work through one lens. Everything he films seems to have a circle in it, so every cut lands on the same circle,
// until the lens turns round and he is the one inside it. Then the picture is pulled back through the letters of his name.
import glyphs from './glyphs.js';
import { cut } from './lens.js';

const INK = '#151515', SHOW = '#F79A1B', RED = '#D52B35', PAPER = '#F2EBDD', BLADES = 9, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (v, a, b) => clamp((v - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const out = (v) => 1 - (1 - clamp(v)) ** 4, io = (v) => (v = clamp(v), v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2), inout = (v) => (v = clamp(v), v < 0.5 ? 8 * v ** 4 : 1 - (-2 * v + 2) ** 4 / 2);
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode?.() ?? Promise.resolve()).catch(() => {}).then(() => ok(i)); i.onerror = no; i.src = src; });
const late = (ms) => new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms));

// when it cuts, which sheet, first frame, how many, how fast
const SHOTS = [[0, 'cup', 0, 18, 13], [1.4, 'rounds', 0, 5, 15], [1.72, 'rounds', 5, 5, 15], [2.02, 'rounds', 10, 5, 15], [2.3, 'rounds', 15, 5, 15], [2.56, 'rounds', 20, 8, 13]];
const T = { iris: 0.2, wide: 0.95, turn: 2.95, side: 3.55, full: 4.3, wall: 4.85, solid: 5.85, open: 6.02, end: 6.85 };

export async function playIntro({ root, canvas, word, code, skip, target, onReveal }) {
  const tall = innerWidth < innerHeight * 0.75, sheets = {}, SIZE = { cup: [6, 560, 560], rounds: [6, 560, 560], mic: tall ? [6, 540, 960] : [4, 960, 600] };
  const rest = Promise.all([['rounds', 'rounds'], ['mic', tall ? 'mic-tall' : 'mic-wide']].map(async ([k, f]) => { sheets[k] = await load(`/media/opening/${f}.webp`); }));
  rest.catch(() => {});
  try { sheets.cup = await Promise.race([load('/media/opening/cup.webp'), late(4000)]); } catch { onReveal(); root.remove(); return; }
  await Promise.race([document.fonts?.load('900 80px "Archivo Variable"'), new Promise((r) => setTimeout(r, 600))]).catch(() => {});

  const ctx = canvas.getContext('2d'), tiny = document.createElement('canvas'), ring = document.createElement('canvas');
  let W, H, D, R, A, B, portrait;
  function size() {
    D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * D; canvas.height = H * D; portrait = W < H * 0.9;
    R = portrait ? Math.min(W * 0.37, H * 0.21) : Math.min(H * 0.335, W * 0.2);
    [A, B] = portrait ? [[W / 2, H * 0.39], [W / 2, H * 0.62]] : [[W * 0.69, H / 2], [W * 0.31, H / 2]];
    engrave(); word.dataset.w = '';
  }
  // the marks on the barrel, drawn once and turned by hand
  function engrave() {
    const s = Math.ceil(R * 2.5 * D), x = ring.getContext('2d'); ring.width = ring.height = s; x.translate(s / 2, s / 2); x.scale(D, D);
    for (let i = 0; i < 132; i++) { x.save(); x.rotate((i / 132) * TAU); x.fillStyle = i % 2 ? '#3a3835' : '#0a0a0a'; x.fillRect(-R * 0.03, -R * 1.235, R * 0.06, R * 0.075); x.restore(); }
    for (let i = 0; i < 72; i++) { x.save(); x.rotate((i / 72) * TAU); x.fillStyle = i % 6 ? '#8b867c' : PAPER; x.fillRect(-0.7, -R * 1.045, i % 6 ? 1.2 : 2, R * (i % 6 ? 0.022 : 0.034)); x.restore(); }
    x.font = `700 ${R * 0.062}px "Archivo Variable", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const around = (text, from, step) => [...text].forEach((c, i) => { x.save(); x.rotate(from + i * step); x.fillText(c, 0, -R * 1.105); x.restore(); });
    x.fillStyle = PAPER; around('FARES ELSBAEY', -0.36, 0.06); ['0.5', '1', '2', '5', '∞'].forEach((n, i) => around(n, 0.9 + i * 0.62, 0.045));
    x.fillStyle = '#ff3b47'; x.save(); x.rotate(-0.55); x.fillRect(-1.5, -R * 1.15, 3, R * 0.12); x.restore();
  }
  size(); addEventListener('resize', size);

  const cell = (name, n, x, y, w, h, alpha = 1) => { const [cols, cw, ch] = SIZE[name], im = sheets[name]; if (!im) return; ctx.globalAlpha *= alpha; ctx.drawImage(im, (n % cols) * cw, Math.floor(n / cols) * ch, cw, ch, x, y, w, h); ctx.globalAlpha /= alpha || 1; };
  // him clipping on the mic, at half speed
  const mic = (t, x, y, w, h) => cell('mic', clamp(Math.floor((t - T.turn - 0.2) * 13.5), 0, 25), x, y, w, h);

  function blades(r, spin, far) {
    const v = Array.from({ length: BLADES }, (_, i) => { const a = spin + (i / BLADES) * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const way = (i) => { const a = spin + ((i + 0.5) / BLADES) * TAU + Math.PI / 2; return [Math.cos(a), Math.sin(a)]; };
    for (let i = 0; i < BLADES; i++) {
      const a = v[(i + 1) % BLADES], b = v[(i + 2) % BLADES], p = way(i), q = way((i + 1) % BLADES), light = 0.5 + 0.5 * Math.cos(Math.atan2(a[1] + p[1] * R * 0.5, a[0] + p[0] * R * 0.5) + 2.2), g = Math.round(17 + light * 24);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + p[0] * far, a[1] + p[1] * far); ctx.lineTo(b[0] + q[0] * far, b[1] + q[1] * far); ctx.lineTo(b[0], b[1]); ctx.closePath(); ctx.fillStyle = `rgb(${g},${g},${g})`; ctx.fill();
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + p[0] * far, a[1] + p[1] * far); ctx.strokeStyle = `rgba(242,235,221,${(0.1 + light * 0.25).toFixed(2)})`; ctx.lineWidth = 1.2; ctx.stroke();
    }
  }
  // the lens: a picture, the glass over it, and the barrel round it. sx is how far it has turned away from us
  function glass(cx, cy, r, sx, side, spin, paint) {
    const flat = Math.max(0.004, Math.abs(sx)), deep = r * 0.42 * Math.sqrt(Math.max(0, 1 - sx * sx)) * side;
    ctx.save(); ctx.translate(cx, cy);
    if (Math.abs(deep) > 0.5) {
      const g = ctx.createLinearGradient(0, -r * 1.22, 0, r * 1.22); g.addColorStop(0, '#4a4642'); g.addColorStop(0.3, '#141312'); g.addColorStop(0.75, '#0c0b0b'); g.addColorStop(1, '#2c2a28');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(deep, 0, r * 1.22 * flat, r * 1.22, 0, 0, TAU); ctx.fill(); ctx.fillRect(Math.min(0, deep), -r * 1.22, Math.abs(deep), r * 2.44);
    }
    ctx.scale(flat, 1);
    const metal = ctx.createLinearGradient(-r, -r, r, r); metal.addColorStop(0, '#34312e'); metal.addColorStop(0.45, '#151413'); metal.addColorStop(1, '#1f1d1b');
    ctx.fillStyle = metal; ctx.beginPath(); ctx.arc(0, 0, r * 1.22, 0, TAU); ctx.fill();
    ctx.save(); ctx.rotate(spin); const k = (r / R) * R * 2.5; ctx.drawImage(ring, -k / 2, -k / 2, k, k); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip(); paint();
    const v = ctx.createRadialGradient(0, 0, r * 0.62, 0, 0, r); v.addColorStop(0, 'rgba(8,7,7,0)'); v.addColorStop(1, 'rgba(8,7,7,.62)'); ctx.fillStyle = v; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    ctx.lineCap = 'round'; ctx.lineWidth = r * 0.028; ctx.strokeStyle = 'rgba(190,215,255,.3)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.9, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke(); ctx.strokeStyle = 'rgba(255,190,150,.16)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.82, Math.PI * 0.12, Math.PI * 0.32); ctx.stroke();
    ctx.restore();
  }

  let start = 0, revealed = false, stopped = false, kept = 0, wait = 0, ready = false, lost = false;
  rest.then(() => { ready = true; }, () => { lost = true; });
  const spinAt = (t) => SHOTS.reduce((a, [at], i) => a + (i ? out((t - at) / 0.34) * (i % 2 ? 0.85 : -0.6) : 0), 0) + io((t - T.iris) / 1.1) * 1.1;

  function type(t) {
    const say = t >= 0.62 && t < T.turn - 0.02 ? 'a' : t >= T.turn + (portrait ? 0.44 : 0.36) && t < T.full - 0.2 ? 'b' : '';
    if (word.dataset.w === say) return;
    const lines = { a: ['Behind', 'the camera'], b: ['In front', 'of it'] }[say]; word.dataset.w = say;
    if (!lines) { word.classList.add('bye'); return; }
    word.classList.remove('bye'); word.replaceChildren(...lines.map((l, i) => { const s = document.createElement('span'); s.textContent = l; s.style.setProperty('--i', i); return s; }));
    // it takes the empty half of the screen, whatever that is, and never the picture
    const edge = R * 1.22, pad = portrait ? W * 0.075 : W * 0.055, room = portrait ? W - pad * 2 : (say === 'a' ? A[0] - edge - pad * 1.6 : W - B[0] - edge - pad * 1.6);
    word.style.cssText = `font-size:100px;left:0;top:0`; const wide = Math.max(...[...word.children].map((s) => s.offsetWidth));
    const fs = Math.min((room / wide) * 100, H * (portrait ? 0.09 : 0.2)), high = fs * 1.84;
    word.style.cssText = `font-size:${fs}px;left:${portrait || say === 'a' ? pad : B[0] + edge + pad * 0.6}px;top:${portrait ? (say === 'a' ? A[1] + edge + H * 0.045 : B[1] - edge - H * 0.045 - high) : (H - high) / 2}px`;
  }

  function draw(t) {
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.globalAlpha = 1; ctx.imageSmoothingQuality = 'high';
    if (t < T.wall) {
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
      const turn = io(part(t, T.turn, T.side)), grow = io(part(t, T.full, T.wall)), far = Math.hypot(W, H);
      // the day breaks from behind the lens while it turns
      const lx = mix(A[0], B[0], turn), ly = mix(A[1], B[1], turn), sun = io(part(t, T.turn + 0.12, T.side + 0.12));
      if (sun) { ctx.fillStyle = SHOW; ctx.beginPath(); ctx.arc(lx, ly, sun * far, 0, TAU); ctx.fill(); }
      const cx = mix(lx, W / 2, grow), cy = mix(ly, H / 2, grow), r = mix(R, far * 0.56, grow ** 1.4), sx = Math.cos(turn * Math.PI), shot = SHOTS.findLast ? SHOTS.findLast((s) => t >= s[0]) : [...SHOTS].reverse().find((s) => t >= s[0]);
      glass(cx, cy, r, sx, turn < 0.5 ? 1 : -1, spinAt(t) + turn * 2.4 + wait * 0.5, () => {
        if (turn >= 0.5) {
          const [, cw, ch] = SIZE.mic, a = cw / ch, full = Math.max(W, H * a) * 1.02, near = tall ? R * 2.7 : R * 2.16 * a, h = Math.max(mix(near, full, grow) / a, Math.min(r * 2.04, H * 1.02 + Math.abs(cy - H / 2) * 2, (W + Math.abs(cx - W / 2) * 2) / a + r)), w = h * a, ax = mix(0.475, 0.5, grow), ay = mix(tall ? 0.45 : 0.5, 0.5, grow);
          mic(t, mix(-w * ax, W / 2 - cx - w / 2, grow), mix(-h * ay, H / 2 - cy - h / 2, grow), w, h); return;
        }
        const [at, sheet, first, count, fps] = shot, since = t - at, n = first + Math.min(count - 1, Math.floor(Math.max(0, since) * fps)), punch = 1 + (1 - out(since / 0.4)) * (at ? 0.12 : 0), s = r * 2.04 * punch;
        ctx.save(); if (at) ctx.rotate((1 - out(since / 0.34)) * (SHOTS.indexOf(shot) % 2 ? -0.32 : 0.24));
        const f = at ? 1 : part(t, T.iris, T.wide - 0.05); // the first one is found out of focus
        if (f < 1 && !at) { const px = Math.max(5, Math.round(5 + f ** 3 * 420)); tiny.width = tiny.height = px; tiny.getContext('2d').drawImage(sheets.cup, (n % 6) * 560, Math.floor(n / 6) * 560, 560, 560, 0, 0, px, px); const b = s * (1.16 - 0.16 * f); ctx.drawImage(tiny, -b / 2, -b / 2, b, b); }
        else cell(sheet, n, -s / 2, -s / 2, s, s);
        ctx.restore();
        const iris = io(part(t, T.iris, T.wide)); if (iris < 1) blades(r * 1.12 * iris, -1.5 * (1 - iris), r * 3);
      });
    } else {
      ctx.clearRect(0, 0, W, H);
      // pull back out of the footage until it is his name on a red wall
      const g = glyphs[`${cut()}FARES`], b = target(), k = inout((t - T.wall) / (T.solid - T.wall));
      const stem = cut() === 'wide' ? [1725, 1972] : [916, 1099], fx = (stem[0] + stem[1]) / 2, fy = g.h * 0.5; // starts inside the upright of the R
      const end = b[2] / g.w, first = Math.max(W / (stem[1] - stem[0]), H / 660) * 1.12, s = Math.exp(mix(Math.log(first), Math.log(end), k));
      const cx = mix(W / 2, b[0] + fx * end, k), cy = mix(H / 2, b[1] + fy * end, k);
      const solid = clamp((t - T.solid + 0.3) / 0.3), rows = 7, op = inout((t - T.open) / (T.end - T.open));
      if (t >= T.open && !revealed) { revealed = true; onReveal(); }
      // the wall leaves as a shutter
      ctx.fillStyle = RED;
      for (let i = 0; i < rows; i++) { const bh = H / rows, o = clamp(op * 1.6 - (i / rows) * 0.6); ctx.fillRect(0, i * bh, W, (bh + 1) * (1 - o)); }
      ctx.save(); ctx.globalAlpha = 1 - clamp((op - 0.55) / 0.35);
      ctx.translate(cx - fx * s, cy - fy * s); ctx.scale(s, s);
      const [, mw, mh] = SIZE.mic, a = mw / mh;
      g.d.forEach((d, i) => {
        const left = g.x[i], box = Math.max(g.w / 5 * 1.3, g.h * 1.06); // the middle of each letter
        ctx.save(); ctx.clip(new Path2D(d));
        if (solid === 1) { ctx.fillStyle = PAPER; ctx.fillRect(left - box, -10, box * 2, g.h + 20); }
        else if (i === 2) {
          // the R holds him: first he is the whole screen, then only the letter
          const cover = Math.max(W, H * a) * 1.02, own = Math.max(g.w / 5 * 1.5, g.h * 1.2 * a) * s, ws = Math.min(cover, own) / s, hs = ws / a;
          const u = clamp((Math.min(1, cover / own) - 0.4) / 0.6), ox = (W / 2 - cx) / s + fx, oy = (H / 2 - cy) / s + fy;
          mic(t, mix(ox, left, u) - ws / 2, mix(oy, fy, u) - hs / 2, ws, hs);
        } else { const [, , from, n, fps] = SHOTS[[5, 0, 0, 2, 4][i]]; cell(i === 1 ? 'cup' : 'rounds', from + (Math.floor(t * fps * 0.7) % n), left - box / 2, (g.h - box) / 2, box, box); }
        if (solid > 0 && solid < 1) { ctx.globalAlpha *= solid; ctx.fillStyle = PAPER; ctx.fillRect(left - box, -10, box * 2, g.h + 20); }
        ctx.restore();
      });
      ctx.restore();
    }
    type(t);
    root.classList.toggle('day', t >= T.turn + 0.3 && t < T.full + 0.2); root.classList.toggle('late', t >= T.full - 0.15);
    code.textContent = `00:00:0${Math.floor(t)}:${String(Math.floor((t % 1) * 25)).padStart(2, '0')}`;
  }

  return new Promise((done) => {
    const finish = () => {
      if (stopped) return; stopped = true;
      if (!revealed) { revealed = true; onReveal(); }
      removeEventListener('resize', size); removeEventListener('keydown', key);
      root.classList.add('gone'); setTimeout(() => root.remove(), 450); done();
    };
    const key = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish(); };
    skip.onclick = finish; addEventListener('keydown', key);
    root.hidden = false;
    const tick = (now) => {
      if (stopped) return;
      start ||= now;
      let t = (now - start) / 1000;
      // the rest of the footage is still on its way: stay on the first cup and keep turning the ring
      if (!ready && t > 1.25) { kept ||= now; wait = (now - kept) / 1000; if (lost || wait > 5) return finish(); start = now - 1250; t = 1.25; }
      if (t >= T.end) return finish();
      draw(t); requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
