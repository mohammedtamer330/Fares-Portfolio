import gsap from 'gsap';
import { $, clamp, part, io, seen, state, clip } from './util.js';

/* The camera flips. A phone films his work, turns over in the hand, and its front camera finds him putting on a mic. */
const FRAMES = 64;
// where the mic hangs in the picture, frame by frame, as parts of its width and height
const MIC = [[5, 0.74, 0.55], [7, 0.62, 0.57], [9, 0.51, 0.57], [12, 0.47, 0.54], [15, 0.467, 0.53], [17, 0.416, 0.52], [20, 0.51, 0.46], [24, 0.55, 0.45]];
const micAt = (f) => { let i = 0; while (i < MIC.length - 2 && f > MIC[i + 1][0]) i++; const a = MIC[i], b = MIC[i + 1], k = part(f, a[0], b[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const backInOut = (v) => { const c = 1.9; return v < 0.5 ? ((2 * v) ** 2 * ((c + 1) * 2 * v - c)) / 2 : ((2 * v - 2) ** 2 * ((c + 1) * (2 * v - 2) + c) + 2) / 2; };

export function createTurn({ rear, player }) {
  const turn = $('#turn'), device = $('#device'), day = $('#turnDay'), wa = $('#turnA'), wb = $('#turnB'), seq = $('#turnSeq'), x = seq.getContext('2d'), video = $('#turnVideo'), lock = $('#micLock'), line = $('#turnLine');
  const bars = [...lock.querySelectorAll('b')], frames = [];
  let on = false, cur = 0, drawn = '';
  const load = () => { if (frames.length) return; for (let i = 0; i < FRAMES; i++) { const im = new Image(); im.decoding = 'async'; im.src = `/media/flip/${String(i + 1).padStart(2, '0')}.webp`; frames.push(im); } };
  seen(turn, (v) => { if (v) load(); }, '150% 0px');
  seen(turn, (v) => { on = v; if (!v) video.pause(); });
  // the nearest frame that has arrived, so a slow connection shows a coarser move and never a hole
  const ready = (f) => { for (let d = 0; d < FRAMES; d++) for (const n of [f - d, f + d]) if (frames[n]?.complete && frames[n].naturalWidth) return n; return -1; };
  gsap.ticker.add((t) => {
    if (!on) return;
    const goal = clamp((scrollY - (turn.getBoundingClientRect().top + scrollY)) / Math.max(1, turn.offsetHeight - innerHeight));
    cur += (goal - cur) * 0.14;
    const p = cur, alive = state.motion, k = part(p, 0.1, 0.4), sway = alive ? Math.sin(t * 0.9) : 0;
    // the hand draws back a little, the phone goes over, passes the end and settles
    const r = alive ? backInOut(k) : p > 0.25 ? 1 : 0, lift = Math.sin(clamp(r) * Math.PI), leave = io(part(p, 0.93, 1));
    device.style.transform = `translate3d(${(lift * -4).toFixed(2)}%,${(sway * 5 - lift * 26 - leave * innerHeight * 0.9).toFixed(1)}px,${(-lift * 180).toFixed(0)}px) rotateY(${(r * 180 + sway * 2.2).toFixed(2)}deg) rotateX(${(lift * 9).toFixed(2)}deg) rotateZ(${(lift * -8 + leave * 7).toFixed(2)}deg) scale(${(1 + part(p, 0.4, 0.9) * 0.08).toFixed(3)})`;
    device.style.setProperty('--shine', (r * 1.6 - 0.3).toFixed(3));
    // daylight comes out of the front lens
    const iris = io(part(p, 0.2, 0.44));
    day.style.clipPath = `circle(${(iris * 78).toFixed(2)}vmax at 50% ${(24 + iris * 26).toFixed(1)}%)`;
    wa.style.transform = `translate3d(${(-io(part(p, 0.13, 0.38)) * 120).toFixed(2)}%,-50%,0)`;
    wb.style.transform = `translate3d(${((1 - io(part(p, 0.28, 0.48))) * 120).toFixed(2)}%,-50%,0)`;
    wb.style.setProperty('--open', (leave * 1.2).toFixed(3));
    line.style.setProperty('--k', part(p, 0.62, 0.7) * (1 - leave));
    if (r < 0.5 && !player.open) clip(video, rear()); else video.pause();
    // he takes his time with the mic, then walks out
    const q = part(p, 0.38, 0.95), f = q < 0.1 ? (q / 0.1) * 6 : q < 0.44 ? 6 + ((q - 0.1) / 0.34) * 13 : 19 + ((q - 0.44) / 0.56) * (FRAMES - 20);
    const n = ready(Math.round(f)); if (n < 0) return;
    const [mx, my] = micAt(f + 1), near = alive ? io(part(f, 6, 11)) * (1 - io(part(f, 16, 23))) : 0, z = 1 + near * 0.62;
    // moving in on the mic without ever showing the edge of the picture
    const cx = clamp(mx, 0.5 / z, 1 - 0.5 / z), cy = clamp(my - 0.03, 0.5 / z, 1 - 0.5 / z), key = `${n}|${z.toFixed(3)}`;
    if (key !== drawn) { drawn = key; x.drawImage(frames[n], (cx - 0.5 / z) * 540, (cy - 0.5 / z) * 960, 540 / z, 960 / z, 0, 0, 540, 960); }
    const seenMic = part(f, 6.5, 9) * (1 - part(f, 19, 22));
    lock.style.opacity = seenMic; lock.style.left = `${((mx - cx) * z + 0.5) * 100}%`; lock.style.top = `${((my - cy) * z + 0.5) * 100}%`;
    lock.style.setProperty('--s', (1.7 - 0.7 * io(part(f, 6.5, 10))).toFixed(3));
    if (seenMic > 0) bars.forEach((b, i) => { b.style.transform = `scaleY(${(0.2 + 0.8 * Math.abs(Math.sin(t * (5 + i * 1.7) + i)) * part(f, 10, 12) * (alive ? 1 : 0.5)).toFixed(2)})`; });
  });
}
