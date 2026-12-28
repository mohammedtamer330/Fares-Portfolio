// The opening: a few seconds of cuts from the real footage, seen through a viewfinder, then through his name.
// Fast cuts stay inside small frames, so the whole screen never flashes.
import glyphs from './glyphs.js';
import { cut } from './lens.js';

const COLS = 9, CW = 405, CH = 720, SHOTS = 18;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const out = (v) => 1 - Math.pow(1 - clamp(v), 4), inout = (v) => (v = clamp(v), v < 0.5 ? 8 * v ** 4 : 1 - Math.pow(-2 * v + 2, 4) / 2);
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function playIntro({ root, canvas, word, code, skip, target, onReveal }) {
  let sheets;
  try {
    sheets = await Promise.race([Promise.all([load('/media/intro/0.webp'), load('/media/intro/1.webp')]), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 3500))]);
  } catch { onReveal(); root.remove(); return; }
  const ctx = canvas.getContext('2d');
  let W, H, D;
  const size = () => { D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * D; canvas.height = H * D; };
  size(); addEventListener('resize', size);

  // one shot, cropped to fill a box. Each has three frames, so it keeps moving while it is up.
  function shot(n, t, x, y, w, h, zoom = 1) {
    n = ((n % SHOTS) + SHOTS) % SHOTS;
    const s = sheets[Math.floor(n / COLS)], f = Math.floor(t * 9) % 3, sx = (n % COLS) * CW, sy = f * CH;
    const k = Math.max(w / CW, h / CH) * zoom, cw = w / k, ch = h / k;
    ctx.drawImage(s, sx + (CW - cw) / 2, sy + (CH - ch) * 0.4, cw, ch, x, y, w, h);
  }
  const tiny = document.createElement('canvas'); tiny.width = 27; tiny.height = 48;

  const T = { wall: 2.35, solid: 3.5, open: 3.75, end: 4.6 };
  let start = 0, revealed = false, stopped = false;
  const words = [[0.75, 1.45, 'Behind the camera'], [1.55, 2.3, 'In front of it']];

  function draw(t) {
    ctx.setTransform(D, 0, 0, D, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const portrait = W < H * 0.9;
    if (t < T.wall) {
      ctx.fillStyle = '#151515'; ctx.fillRect(0, 0, W, H);
      const h = Math.min(H * 0.62, W * 1.2), w = h * 9 / 16, x = (W - w) / 2, y = (H - h) / 2;
      if (t < 0.6) {
        // pull focus on the first frame
        const f = out(t / 0.5), g = tiny.getContext('2d'), px = Math.max(4, Math.round(4 + f * f * 270));
        ctx.globalAlpha = clamp(t / 0.18);
        if (f < 0.97) { tiny.width = px; tiny.height = Math.round(px * 16 / 9); g.drawImage(sheets[1], 8 * CW, 0, CW, CH, 0, 0, tiny.width, tiny.height); ctx.imageSmoothingEnabled = true; ctx.drawImage(tiny, x, y, w, h); }
        else shot(17, t, x, y, w, h);
        ctx.globalAlpha = 1;
      } else {
        const beat = t - 0.6, n = Math.floor(beat / 0.15);
        // side frames slide in and change one at a time, the middle one cuts fast
        const side = out((t - 0.95) / 0.5), gap = portrait ? 6 : 14;
        const sh = h * 0.8, sw = w * 0.8;
        for (const [dir, off] of [[-1, 5], [1, 11]]) {
          const sx = W / 2 + dir * (w / 2 + gap + sw / 2) - sw / 2 + dir * (1 - side) * W * 0.4;
          shot(off + Math.floor((beat + (dir > 0 ? 0.2 : 0)) / 0.42), t, sx, (H - sh) / 2 + dir * H * 0.05 * side, sw, sh);
        }
        if (!portrait) for (const [dir, off] of [[-1, 2], [1, 8]]) {
          const far = out((t - 1.3) / 0.5), fh = h * 0.62, fw = w * 0.62;
          shot(off + Math.floor((beat + 0.1 * dir) / 0.5), t, W / 2 + dir * (w / 2 + gap * 2 + sw + fw / 2) - fw / 2 + dir * (1 - far) * W * 0.5, (H - fh) / 2 - dir * H * 0.09 * far, fw, fh);
        }
        const hold = Math.floor(beat / 0.6) % 2 === 1 && beat % 0.6 < 0.24;
        const kick = 1 + (1 - out((beat % 0.15) / 0.15)) * 0.05;
        shot(hold ? 12 : n, hold ? 0 : t, x, y, w, h, kick);
        if (hold) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#D52B35'; ctx.fillRect(x, y, w, h); ctx.globalCompositeOperation = 'source-over'; }
      }
    } else {
      // pull back out of the footage until it is his name on a red wall
      const g = glyphs[`${cut()}FARES`], b = target(), k = inout((t - T.wall) / (T.solid - T.wall));
      const stem = cut() === 'wide' ? [1725, 1972] : [916, 1099], fx = (stem[0] + stem[1]) / 2, fy = g.h * 0.5; // starts inside the upright of the R
      const end = b[2] / g.w, startScale = Math.max(W / (stem[1] - stem[0]), H / 660) * 1.12, s = Math.exp(Math.log(startScale) + (Math.log(end) - Math.log(startScale)) * k);
      const cx = W / 2 + (b[0] + fx * end - W / 2) * k, cy = H / 2 + (b[1] + fy * end - H / 2) * k;
      const solid = clamp((t - T.solid + 0.25) / 0.25), blades = 7, op = inout((t - T.open) / (T.end - T.open));
      if (t >= T.open && !revealed) { revealed = true; onReveal(); }
      // the wall leaves as a shutter
      ctx.fillStyle = '#D52B35';
      for (let i = 0; i < blades; i++) {
        const bh = H / blades, o = clamp(op * 1.6 - (i / blades) * 0.6);
        ctx.fillRect(0, i * bh, W, (bh + 1) * (1 - o));
      }
      ctx.save(); ctx.globalAlpha = 1 - clamp((op - 0.55) / 0.35);
      ctx.translate(cx - fx * s, cy - fy * s); ctx.scale(s, s);
      g.d.forEach((d, i) => {
        const path = new Path2D(d), left = g.x[i];
        ctx.save(); ctx.clip(path);
        const w = g.w / 5 * 1.25, h = Math.max(g.h, w * 16 / 9);
        if (i === 2) {
          // the R holds one shot, him clipping on the mic: first it is the whole screen, then only the letter
          const cover = Math.max(W, H * 9 / 16) * 1.45, own = g.w / 5 * 1.5 * s, ws = Math.min(cover, own) / s, hs = ws * 16 / 9;
          const u = clamp((Math.min(1, cover / own) - 0.4) / 0.6), ox = (W / 2 - cx) / s + fx, oy = (H / 2 - cy) / s + fy;
          shot(17, t, ox + (left - ox) * u - ws / 2, oy + (fy - oy) * u - hs * 0.45, ws, hs);
        } else shot(i * 4 + Math.floor((t + i * 0.13) / 0.34), t, left - w / 2, (g.h - h) / 2, w, h);
        if (solid > 0) { ctx.globalAlpha *= solid; ctx.fillStyle = '#F2EBDD'; ctx.fillRect(left - w, -10, w * 2, g.h + 20); }
        ctx.restore();
      });
      ctx.restore();
    }
    const w = words.find(([a, z]) => t >= a && t < z);
    if (w && word.dataset.w !== w[2]) { word.dataset.w = w[2]; word.innerHTML = w[2].split(' ').map((x, i) => `<span style="--i:${i}">${x}</span>`).join(' '); }
    if (!w && word.dataset.w) { word.dataset.w = ''; word.textContent = ''; }
    root.classList.toggle('late', t >= T.wall);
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
      const t = (now - start) / 1000;
      if (t >= T.end) return finish();
      draw(t); requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
