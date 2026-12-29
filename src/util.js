import gsap from 'gsap';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const part = (v, a, b) => clamp((v - a) / (b - a));
export const io = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2), out = (v) => 1 - (1 - v) ** 3;
export const hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
export const root = document.documentElement;
export const letters = /[\u0600-\u06ff]/;
export const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
export const seen = (el, fn, margin = '0px') => new IntersectionObserver(([e]) => fn(e.isIntersecting), { rootMargin: margin }).observe(el);

export const state = { motion: store.get('motion') !== 'off', busy: false, pointer: false, touching: false, px: 0, py: 0, last: -9, open: 0, grow: 0, focusBack: 0, focusMan: 0, zoom: 1, dim: 0, parX: 0, parY: 0 };

// a silent looping clip. Safari and in-app browsers only start one by themselves when the attributes themselves are there
export function reel(props = {}) {
  const v = make('video', { loop: true, preload: 'none', ...props });
  for (const a of ['muted', 'playsinline', 'webkit-playsinline', 'disableremoteplayback']) v.setAttribute(a, '');
  v.muted = true; v.defaultMuted = true;
  // it only takes over from the still picture once there is a real picture in it
  v.addEventListener('playing', () => { if (v.videoWidth) v.classList.add('on'); });
  v.addEventListener('emptied', () => v.classList.remove('on'));
  return v;
}
export function clip(video, src) {
  if (!video) return;
  if (!src || !state.motion || state.busy) { video.pause(); return; }
  if (video.dataset.src !== src) { video.dataset.src = src; video.classList.remove('on'); video.src = src; }
  if (video.paused) video.play().catch(() => {}); // refused (low power, data saver): the still picture stays
}
export function magnet(el, pull = 0.35) {
  if (!hover) return;
  const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
  el.addEventListener('pointermove', (e) => { const b = el.getBoundingClientRect(); x((e.clientX - b.left - b.width / 2) * pull); y((e.clientY - b.top - b.height / 2) * pull); });
  el.addEventListener('pointerleave', () => { x(0); y(0); });
}
// a picture that comes into focus when it has arrived, and steps aside if it never does
export function still(src, props = {}) {
  const img = make('img', { alt: '', loading: 'lazy', decoding: 'async', ...props, className: `pull ${props.className ?? ''}` });
  img.addEventListener('load', () => img.classList.add('in'));
  img.addEventListener('error', () => { img.closest('.pic, .film button, .cover')?.classList.add('bare'); img.remove(); });
  img.src = src;
  if (img.complete && img.naturalWidth) img.classList.add('in');
  return img;
}
export const minutes = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
