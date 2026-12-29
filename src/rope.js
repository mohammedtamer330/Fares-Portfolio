import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, clamp, state } from './util.js';

/* The red line is a real rope: 64 weights on a string that carries him. He drops onto it, it gives under him and throws him back a little,
   and it can be pulled like a bowstring. Everything is worked out in his own size, so a phone and a wide screen behave the same. */
const N = 64, STEP = 1 / 840, SEAT = { x: 0.338, y: 0.622 };

export function createString() {
  const y = new Float64Array(N), v = new Float64Array(N);
  const s = { y, v, man: { y: -1, v: 0, tilt: 0, spin: 0 }, seat: 44, unit: 300, hold: null, tension: 1, mass: 156, shake: 0 };
  s.set = (seat, unit) => { s.seat = clamp(Math.round(seat), 6, N - 7); s.unit = unit; const give = 1 / s.seat + 1 / (N - 1 - s.seat); s.tension = s.mass * 42 / give; };
  s.step = (dt) => {
    const m = s.man, g = 9.6 * s.unit, k = s.seat;
    for (let left = Math.min(dt, 0.04); left > 0; left -= STEP) {
      // the further it is stretched the harder it pulls back
      const deep = y[k] / (s.unit * 0.42), T = s.tension * (1 + deep * deep * 0.8);
      const at = (y[k - 1] + y[k] + y[k + 1]) / 3, press = Math.max(0, m.y - at) * s.mass * 5200, slow = press > 0 ? (m.v - v[k]) * s.mass * 9 : 0, push = Math.max(0, press + slow);
      for (let i = 1; i < N - 1; i++) {
        let a = T * (y[i - 1] + y[i + 1] - 2 * y[i]) - v[i] * 4 + (v[i - 1] + v[i + 1] - 2 * v[i]) * 90;
        if (Math.abs(i - k) < 2) a += push / 3;
        if (s.hold) { const d = i - s.hold.i; if (Math.abs(d) < 3) a += (s.hold.y - y[i]) * 60000 * Math.exp(-d * d / 2) - v[i] * 160; }
        v[i] += a * STEP;
      }
      for (let i = 1; i < N - 1; i++) y[i] += v[i] * STEP;
      const before = m.v;
      m.v += (g - push / s.mass + s.shake - (press > 0 ? m.v * 1.5 : 0)) * STEP; m.y += m.v * STEP;
      // his weight swings behind the movement
      m.spin += (-90 * m.tilt - 5 * m.spin + (m.v - before) / STEP / s.unit * 1.5 + ((y[k + 3] - y[k - 3]) / s.unit) * 60) * STEP; m.tilt += m.spin * STEP;
    }
  };
  s.rest = () => { s.man.y = 0; s.man.v = 0; for (let i = 0; i < 240; i++) s.step(1 / 30); v.fill(0); s.man.v = 0; s.man.spin = 0; };
  return s;
}

export function createRope({ lenis }) {
  const box = $('#ropeBox'), man = $('#reclined'), line = $('#ropeLine'), grip = $('#rope');
  if (!box) return;
  const s = createString();
  let W = 0, w = 0, left = 0, on = false, landed = false, speed = 0, busy = false;
  function size() {
    W = box.clientWidth; w = man.offsetWidth; left = man.offsetLeft;
    const old = s.unit; s.set(((left + w * SEAT.x) / W) * (N - 1), w);
    if (landed && old !== s.unit) { s.y.fill(0); s.v.fill(0); s.rest(); }
    draw();
  }
  function draw() {
    const dx = W / (N - 1); let d = `M${-dx} 0L0 0`;
    for (let i = 1; i < N - 1; i++) { const x = i * dx; d += `Q${x.toFixed(1)} ${s.y[i].toFixed(2)} ${(x + dx / 2).toFixed(1)} ${((s.y[i] + s.y[i + 1]) / 2).toFixed(2)}`; }
    line.setAttribute('d', `${d}L${W + dx} 0`);
    man.style.transform = `translate3d(0,${(s.man.y - 3).toFixed(2)}px,0) rotate(${clamp(s.man.tilt * 9, -16, 16).toFixed(2)}deg)`;
  }
  const drop = () => { if (landed) return; landed = true; man.style.opacity = 1; if (state.motion) { s.man.y = -w * 1.15; s.man.v = 0; s.man.tilt = -1.4; } else s.rest(); draw(); };
  new ResizeObserver(size).observe(box); man.addEventListener('load', size);
  ScrollTrigger.create({ trigger: grip, start: 'top 82%', onEnter: drop, onEnterBack: drop });
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { rootMargin: '20% 0px' }).observe(box);
  gsap.ticker.add((t, ms) => {
    if (!on || !landed) return;
    if (!state.motion) { if (busy) { busy = false; s.hold = null; s.y.fill(0); s.v.fill(0); s.rest(); draw(); } return; }
    busy = true;
    // the page is what the rope is tied to: pull the page and he feels it
    const now = lenis.velocity || 0, jolt = clamp((now - speed) * 60, -2600, 2600); speed = now; s.shake = jolt * (w / 300) + Math.sin(t * 1.9) * w * 0.12;
    s.step(ms / 1000); draw();
  });

  /* pull it, let go, and he flies. A tap on him is enough on a phone */
  const spot = (e) => { const b = grip.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - (b.top + b.height / 2) }; };
  const near = (x) => clamp(Math.round((x / W) * (N - 1)), 3, N - 4);
  const kick = (power) => { if (state.motion && landed) { s.man.v -= power * w; s.man.spin += (Math.random() - 0.5) * 9; } };
  grip.addEventListener('pointerdown', (e) => {
    if (!state.motion || !landed) return;
    if (e.pointerType !== 'mouse') { const p = spot(e), i = near(p.x); for (let k = -4; k <= 4; k++) if (i + k > 0 && i + k < N - 1) s.v[i + k] += w * 9 * Math.exp(-k * k / 5); kick(2.1); return; }
    grip.setPointerCapture(e.pointerId); grip.classList.add('held'); const p = spot(e); s.hold = { i: near(p.x), y: p.y };
  });
  grip.addEventListener('pointermove', (e) => {
    if (!state.motion || e.pointerType !== 'mouse') return;
    const p = spot(e);
    if (s.hold) { s.hold.y = clamp(p.y, -w * 0.8, w * 0.95); s.hold.i = near(p.x); return; }
    const i = near(p.x), over = p.y - s.y[i]; // brushing across it is a pluck
    if (e.movementY && Math.abs(over) < Math.abs(e.movementY) + 5) for (let k = -3; k <= 3; k++) s.v[i + k] += clamp(e.movementY, -30, 30) * w * 0.14 * Math.exp(-k * k / 4);
  });
  const free = () => { if (!s.hold) return; const far = s.hold.y; s.hold = null; grip.classList.remove('held'); if (Math.abs(far) > w * 0.12) kick(clamp(Math.abs(far) / w, 0.2, 0.8) * 2.4); };
  grip.addEventListener('pointerup', free); grip.addEventListener('pointercancel', free);
  man.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') e.preventDefault(); kick(2.6); });
}
