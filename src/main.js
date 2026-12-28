import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/readex-pro';
import '@fontsource/lalezar/arabic.css';
import '@fontsource/lalezar/latin.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import Lenis from 'lenis';
import { works, scenes } from './works.js';
import { contact, developer, episodes, journey, skills } from './site.js';
import { merge, readDrive } from './drive.js';
import { createLens } from './lens.js';
import { playIntro } from './intro.js';
import { createPlayer } from './player.js';
import { icon } from './icons.js';

gsap.registerPlugin(ScrollTrigger, Flip);
ScrollTrigger.config({ ignoreMobileResize: true });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (v, a, b) => clamp((v - a) / (b - a));
const io = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2), out = (v) => 1 - (1 - v) ** 3;
const hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
const root = document.documentElement;
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };

/* ---------- motion: on for everyone, with a switch that stays where you leave it ---------- */
const state = { motion: store.get('motion') !== 'off', pointer: false, touching: false, px: 0, py: 0, last: -9, open: 0, grow: 0, focusBack: 0, focusMan: 0, zoom: 1, dim: 0, parX: 0, parY: 0 };
const motionBtn = $('#motion');
const lenis = new Lenis({ lerp: 0.1, anchors: false });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
function setMotion(on) {
  state.motion = on;
  store.set('motion', on ? 'on' : 'off');
  root.classList.toggle('still', !on);
  lenis.options.smoothWheel = on;
  motionBtn.setAttribute('aria-pressed', on);
  motionBtn.lastElementChild.textContent = on ? 'Motion on' : 'Motion off';
  if (!on) $$('video').forEach((v) => { if (v.muted) v.pause(); });
}
setMotion(state.motion);
motionBtn.onclick = () => setMotion(!state.motion);
const go = (target) => {
  const el = typeof target === 'string' ? $(target) : target;
  if (el) lenis.scrollTo(el, { duration: 1.4, easing: (x) => 1 - (1 - x) ** 4 });
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.hash.length < 2) return;
  e.preventDefault(); go(a.hash);
});

/* ---------- small helpers for silent looping clips: few at a time, only on screen ---------- */
function clip(video, src) {
  if (!video) return;
  if (!src || !state.motion) { video.pause(); return; }
  if (video.dataset.src !== src) { video.dataset.src = src; video.src = src; }
  video.muted = true; video.loop = true; video.playsInline = true;
  video.play().catch(() => {});
}
const seen = (el, fn, margin = '0px') => new IntersectionObserver(([e]) => fn(e.isIntersecting), { rootMargin: margin }).observe(el);
function magnet(el, pull = 0.35) {
  if (!hover) return;
  const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
  el.addEventListener('pointermove', (e) => { const b = el.getBoundingClientRect(); x((e.clientX - b.left - b.width / 2) * pull); y((e.clientY - b.top - b.height / 2) * pull); });
  el.addEventListener('pointerleave', () => { x(0); y(0); });
}

/* ---------- player ---------- */
const player = createPlayer({ el: $('#player'), onOpen: () => { lenis.stop(); $$('main video').forEach((v) => v.pause()); }, onClose: () => { lenis.start(); refreshClips(); } });
let all = merge('work', works), bts = merge('bts', scenes), extra = [];
const label = (v, text) => (v.client ? v : { ...v, label: text });

/* ---------- scene 1 and 2: the opening and the lens ---------- */
const set = $('#set'), hero = $('.hero'), flipper = $('#flipper');
const lens = createLens({ set, canvas: $('#glass'), layers: $('#layers'), state });
const point = (e) => {
  const b = set.getBoundingClientRect();
  state.px = e.clientX - b.left; state.py = e.clientY - b.top; state.last = gsap.ticker.time;
  state.parX = (state.px / b.width - 0.5) * 2; state.parY = (state.py / b.height - 0.5) * 2;
};
set.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { state.pointer = true; point(e); } });
set.addEventListener('pointerleave', () => { state.pointer = false; });
set.addEventListener('touchstart', (e) => { state.touching = true; point(e.touches[0]); }, { passive: true });
set.addEventListener('touchmove', (e) => point(e.touches[0]), { passive: true });
for (const n of ['touchend', 'touchcancel']) set.addEventListener(n, () => { state.touching = false; state.last = gsap.ticker.time; }, { passive: true });
flipper.onclick = (e) => {
  e.stopPropagation();
  const on = state.open < 0.5;
  state.open = on ? 1 : 0;
  flipper.setAttribute('aria-pressed', on);
  flipper.textContent = on ? 'Back behind the camera' : 'See the other side';
  set.classList.toggle('flipped', on);
};
let heroOn = true, drift = 0;
seen(hero, (v) => { heroOn = v; });
gsap.ticker.add((t, ms) => {
  if (!heroOn) return;
  if (!state.pointer && !state.touching && state.motion) { drift += ms / 1000; state.parX += (Math.sin(drift * 0.35) * 0.6 - state.parX) * 0.03; state.parY += (Math.cos(drift * 0.28) * 0.4 - state.parY) * 0.03; }
  const p = clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
  state.zoom = 1 + io(p) * 0.45; state.dim = part(p, 0.45, 0.98); leave.p = p;
  state.grow = enter.grow * (1 - out(part(p, 0, 0.4)));
  state.focusMan = enter.man + part(p, 0.15, 0.9) * 26; state.focusBack = enter.back + part(p, 0, 0.6) * 18;
  set.style.setProperty('--gone', part(p, 0.05, 0.35));
  lens.frame(t);
});
const enter = { grow: 0, man: 30, back: 40 }, leave = { p: 0 };
function reveal() {
  state.t0 = gsap.ticker.time + 1.6;
  root.classList.remove('opening'); root.classList.add('ready');
  gsap.timeline()
    .to(enter, { back: 0, duration: 1.1, ease: 'power2.out' }, 0)
    .to(enter, { man: 0, duration: 1.3, ease: 'power2.inOut' }, 0.15)
    .to(enter, { grow: 1, duration: 1.3, ease: 'back.out(1.5)' }, 0.9)
    .fromTo('.says p, .flipper', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.1, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.7);
}
const deep = location.hash.startsWith('#v=');
const skipIntro = deep || location.hash.length > 1 || !state.motion || store.get('seen') === '1' || scrollY > 50;
if ('scrollRestoration' in history && !skipIntro) history.scrollRestoration = 'manual';
const lensReady = lens.start().catch(() => { set.classList.add('plain'); });
if (skipIntro) { root.classList.remove('opening'); $('#intro').remove(); lensReady.then(reveal); } else {
  lenis.stop();
  store.set('seen', '1');
  playIntro({
    root: $('#intro'), canvas: $('#introCanvas'), word: $('#introWord'), code: $('#introCode'), skip: $('#introSkip'),
    target: () => { const b = $('#wFares').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; },
    onReveal: () => { enter.back = 0; reveal(); },
  }).then(() => lenis.start());
}

/* ---------- text comes into focus, word by word ---------- */
const split = (el) => {
  const words = el.textContent.split(/\s+/).filter(Boolean);
  el.replaceChildren(make('span', { className: 'sr', textContent: words.join(' ') }));
  words.forEach((w, i) => { el.append(make('span', { className: 'w', textContent: w, ariaHidden: 'true' }), i < words.length - 1 ? ' ' : ''); });
  return $$('.w', el);
};
const bigWords = split($('#bigline'));
ScrollTrigger.create({
  trigger: '#line', start: 'top 85%', end: 'top -5%', scrub: true,
  onUpdate: ({ progress: p }) => bigWords.forEach((w, i) => {
    const k = part(p, (i / bigWords.length) * 0.8, (i / bigWords.length) * 0.8 + 0.2);
    w.style.opacity = 0.1 + 0.9 * k; w.style.filter = k > 0.98 ? 'none' : `blur(${((1 - k) * 9).toFixed(1)}px)`;
  }),
});
if (state.motion) for (const h of $$('.head h2, .sheet-head h2, .cv h2')) {
  const words = split(h);
  gsap.fromTo(words, { opacity: 0, filter: 'blur(22px)', scale: 1.12 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 1, stagger: 0.12, ease: 'power3.out', clearProps: 'filter,transform', scrollTrigger: { trigger: h, start: 'top 86%' } });
}
if (state.motion) gsap.utils.toArray('.facts p, .head p, .show-intro > div > *, .cv-text > p, .cv-text .row').forEach((n) => gsap.from(n, { y: 34, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: n, start: 'top 90%' } }));

/* ---------- scene 3: featured projects run through the gate, one after another ---------- */
const gate = $('#gate'), rushes = $('#rushes'), nameBox = $('#rushName'), bits = $('#bits'), dots = $('#rushDots');
const BANDS = 5;
let featured = [], rush = { cur: 0, goal: 0, on: -1, visible: false }, gateVideo;
const pick = () => { const f = all.filter((v) => v.featured); return (f.length >= 3 ? f : all).slice(0, 6); };
const letters = /[\u0600-\u06ff]/;
function buildRushes() {
  featured = pick();
  rushes.hidden = !featured.length;
  rushes.style.setProperty('--n', featured.length);
  gate.replaceChildren(...featured.map((v) => {
    const card = make('div', { className: 'reel' });
    for (let i = 0; i < BANDS; i++) { const b = make('i'); b.style.cssText = `--b:${i};background-image:url("${v.poster}")`; card.append(b); }
    return card;
  }), gateVideo = make('video', { muted: true, loop: true, playsInline: true, preload: 'none' }));
  nameBox.replaceChildren(...featured.map((v) => { const n = v.client || v.title; return make('span', { className: letters.test(n) ? 'ar' : '' }, ...(n.length > 22 ? [n.slice(0, 20)] : n.split(' ')).map((w) => make('b', { textContent: w }))); }));
  bits.replaceChildren(...featured.map((v) => make('div', { className: 'pair' }, ...(v.ready ? ['a', 'b'].map((k) => make('img', { src: `/media/work/${v.id}-${k}.webp`, alt: '', loading: 'lazy', width: 480, height: 853 })) : []))));
  dots.replaceChildren(...featured.map((v, i) => { const b = make('button', { type: 'button', ariaLabel: `Go to ${v.client || v.title}` }); b.onclick = () => lenis.scrollTo(rushTop() + ((i + 0.5) / featured.length) * rushRun(), { duration: 1.1 }); return make('li', {}, b); }));
  rush.on = -1; fitNames(); drawRush(true);
}
const rushTop = () => rushes.getBoundingClientRect().top + scrollY, rushRun = () => rushes.offsetHeight - innerHeight;
function fitNames() {
  const w = nameBox.clientWidth, h = nameBox.clientHeight;
  for (const s of nameBox.children) { s.style.fontSize = '100px'; s.style.fontSize = `${Math.min(w / s.offsetWidth, h / s.offsetHeight) * 98}px`; }
}
function drawRush(force) {
  const n = featured.length; if (!n) return;
  const x = rush.cur, W = innerWidth;
  [...gate.children].slice(0, n).forEach((card, i) => {
    const d = x - (i + 0.5); // minus half to half: this project's own stretch of scroll
    const inn = i === 0 ? 1 : io(part(d, -0.62, -0.28)), gone = i === n - 1 ? 0 : io(part(d, 0.38, 0.72));
    const show = state.motion ? inn > 0 && gone < 1 : i === clamp(Math.floor(x), 0, n - 1);
    card.style.visibility = show ? 'visible' : 'hidden';
    if (show) [...card.children].forEach((b, j) => {
      const dir = j % 2 ? 1 : -1, lag = 1 + j * 0.16;
      const px = state.motion ? dir * ((1 - inn) * lag - gone * lag) * W * 0.8 : 0;
      b.style.transform = `translate3d(${px.toFixed(1)}px,0,0) scaleX(${(1 + Math.min(1, (1 - inn + gone) * 2) * 0.35).toFixed(3)})`;
    });
    const name = nameBox.children[i], pair = bits.children[i];
    const y = (1 - io(part(d, -0.55, -0.25))) * (i ? 1 : 0) - (i < n - 1 ? io(part(d, 0.35, 0.65)) : 0);
    name.style.visibility = Math.abs(y) < 1 ? 'visible' : 'hidden';
    name.style.transform = `translate3d(${(-d * 5).toFixed(2)}%,${(y * 110).toFixed(2)}%,0)`;
    [...pair.children].forEach((img, j) => {
      const k = out(part(d, (i ? -0.4 : -0.9) + j * 0.08, -0.1 + j * 0.08 - (i ? 0 : 0.5))) * (1 - (i < n - 1 ? part(d, 0.3, 0.5) : 0));
      img.style.clipPath = `inset(${j ? (1 - k) * 100 : 0}% 0 ${j ? 0 : (1 - k) * 100}% 0)`;
      img.style.transform = `translate3d(0,${((j ? 1 : -1) * d * 26).toFixed(1)}%,0)`;
    });
  });
  const on = clamp(Math.floor(x), 0, n - 1);
  const settled = Math.abs(x - (on + 0.5)) < 0.37 || (on === 0 && x < 0.87) || (on === n - 1 && x > n - 0.87);
  if (on !== rush.on || force) {
    rush.on = on;
    const v = featured[on];
    $('#rushTitle').textContent = v.title; $('#rushClient').textContent = [v.client, v.kind].filter(Boolean).join(', ');
    [...dots.children].forEach((d, i) => d.firstChild.setAttribute('aria-current', i === on));
  }
  const playing = settled && rush.visible && !player.open;
  gateVideo.classList.toggle('on', playing && state.motion && gateVideo.dataset.id === featured[on].id && gateVideo.readyState > 2);
  if (playing && state.motion) { if (gateVideo.dataset.id !== featured[on].id || gateVideo.paused) { gateVideo.dataset.id = featured[on].id; clip(gateVideo, featured[on].loop); } } else gateVideo.pause();
}
$('#rushOpen').onclick = () => player.start(featured, featured[rush.on].id, gate);
gate.onclick = () => player.start(featured, featured[rush.on].id, gate);
seen(rushes, (v) => { rush.visible = v; if (!v) gateVideo?.pause(); });
gsap.ticker.add(() => {
  if (!rush.visible) return;
  rush.goal = clamp((scrollY - rushTop()) / Math.max(1, rushRun())) * featured.length;
  rush.cur += (rush.goal - rush.cur) * 0.16;
  drawRush();
});

/* ---------- everything he has shot ---------- */
const wall = $('#wall'), filters = $('#filters');
let filter = '';
function card(v, list) {
  const img = make('img', { src: v.poster, alt: '', loading: 'lazy', width: 720, height: Math.round(720 / (v.ratio || 0.5625)) });
  img.onerror = () => { img.remove(); };
  const pic = make('span', { className: 'pic' }, img);
  if (v.fresh) pic.append(make('em', { textContent: 'New' }));
  const b = make('button', { type: 'button' }, pic, make('span', { className: 'cap' }, make('b', { textContent: v.title, dir: 'auto' }), make('small', { textContent: [v.client, v.dur ? `${Math.floor(v.dur / 60)}:${String(v.dur % 60).padStart(2, '0')}` : ''].filter(Boolean).join(', '), dir: 'auto' })));
  let video;
  const play = (on) => {
    if (on && state.motion && v.type !== 'image') { video ??= pic.appendChild(make('video', { muted: true, playsInline: true, loop: true, preload: 'none' })); clip(video, v.loop); video.onplaying = () => { if (video.videoWidth) video.classList.add('on'); }; } else { video?.classList.remove('on'); video?.pause(); }
  };
  if (hover) { b.addEventListener('pointerenter', () => play(true)); b.addEventListener('pointerleave', () => play(false)); b.addEventListener('focus', () => play(true)); b.addEventListener('blur', () => play(false)); }
  b.onclick = () => player.start(list(), v.id, pic);
  const li = make('li', {}, make('div', { className: 'card' }, b));
  li.dataset.id = v.id; li.dataset.client = v.client; li.play = play;
  return li;
}
const shown = () => all.filter((v) => !filter || v.client === filter);
function buildWall() {
  wall.replaceChildren(...all.map((v) => card(v, shown)));
  // as many columns as leaves the last row closest to full
  wall.style.setProperty('--cols', [4, 5, 3].sort((a, b) => (a - (all.length % a || a) + (a === 3 ? 1.5 : 0)) - (b - (all.length % b || b) + (b === 3 ? 1.5 : 0)))[0]);
  const clients = [...new Set(all.map((v) => v.client).filter(Boolean))];
  if (filter && !clients.includes(filter)) filter = '';
  filters.replaceChildren(...['', ...clients].map((c) => {
    const n = all.filter((v) => !c || v.client === c).length;
    const b = make('button', { type: 'button', ariaPressed: String(filter === c) }, make('span', { textContent: c || 'All', dir: 'auto' }), make('sup', { textContent: n }));
    b.onclick = () => {
      filter = c;
      const s = Flip.getState([...wall.children]);
      $$('button', filters).forEach((x) => x.setAttribute('aria-pressed', x === b));
      apply();
      wall.scrollTo({ left: 0 });
      if (state.motion) Flip.from(s, { duration: 0.7, ease: 'expo.inOut', absolute: true, onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.5 }), onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.8, duration: 0.3 }), onComplete: () => { gsap.set(wall.children, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
      else ScrollTrigger.refresh();
    };
    return b;
  }));
  filters.hidden = clients.length < 2;
  apply();
}
function apply() {
  let n = 0;
  for (const li of wall.children) { li.hidden = !!filter && li.dataset.client !== filter; if (!li.hidden) li.style.setProperty('--i', n++); }
  $('#wallNote').textContent = all.length ? '' : 'New work is on its way. Follow the Instagram links below in the meantime.';
}
// each column of the wall drifts at its own pace
const speeds = [0, -0.34, 0.16, -0.2];
gsap.ticker.add(() => {
  if (!wallOn || innerWidth <= 820) return;
  const b = wall.getBoundingClientRect(), mid = (innerHeight / 2 - b.top - b.height / 2) / innerHeight, cols = getComputedStyle(wall).gridTemplateColumns.split(' ').length;
  for (const li of wall.children) if (!li.hidden) li.firstChild.style.transform = state.motion ? `translate3d(0,${(mid * speeds[(li.style.getPropertyValue('--i') || 0) % cols % 4] * 170).toFixed(1)}px,0)` : 'none';
});
let wallOn = false;
seen(wall, (v) => { wallOn = v; if (!v) [...wall.children].forEach((li) => li.play?.(false)); });
// on touch screens the card in the middle plays by itself
function touchWall(list) {
  if (hover) return;
  let t;
  const run = () => { const b = list.getBoundingClientRect(), c = b.left + b.width / 2; let best, d = 1e9; for (const li of list.children) { const r = li.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - c); if (!li.hidden && x < d) { d = x; best = li; } } [...list.children].forEach((li) => li.play?.(li === best && b.top < innerHeight * 0.8 && b.bottom > innerHeight * 0.2)); };
  list.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(run, 140); }, { passive: true });
  new IntersectionObserver(run, { threshold: [0.2, 0.6] }).observe(list);
}
touchWall(wall);

/* ---------- scene 4: the camera flips ---------- */
const turn = $('#turn'), device = $('#device'), day = $('#turnDay'), wa = $('#turnA'), wb = $('#turnB'), seq = $('#turnSeq'), seqx = seq.getContext('2d'), turnVideo = $('#turnVideo');
const FRAMES = 64, frames = [];
let turnOn = false, turnCur = 0, lastFrame = -1;
const loadFrames = () => { if (frames.length) return; for (let i = 0; i < FRAMES; i++) { const im = new Image(); im.decoding = 'async'; im.src = `/media/flip/${String(i + 1).padStart(2, '0')}.webp`; frames.push(im); } };
seen(turn, (v) => { if (v) loadFrames(); }, '150% 0px');
seen(turn, (v) => { turnOn = v; if (!v) turnVideo.pause(); });
let idle = 0;
gsap.ticker.add((t, ms) => {
  if (!turnOn) return;
  const goal = clamp((scrollY - (turn.getBoundingClientRect().top + scrollY)) / Math.max(1, turn.offsetHeight - innerHeight));
  turnCur += (goal - turnCur) * 0.14;
  const p = turnCur, r = state.motion ? io(part(p, 0.1, 0.44)) : p > 0.3 ? 1 : 0, sway = state.motion ? Math.sin(t * 0.9) : 0;
  const lift = Math.sin(r * Math.PI);
  device.style.transform = `translate3d(0,${(sway * 5).toFixed(1)}px,0) rotateY(${(r * 180 + sway * 2.2).toFixed(2)}deg) rotateZ(${(lift * -7).toFixed(2)}deg) scale(${(1 - lift * 0.16 + part(p, 0.44, 0.9) * 0.08).toFixed(3)})`;
  const iris = io(part(p, 0.19, 0.46));
  day.style.clipPath = `circle(${(iris * 78).toFixed(2)}vmax at 50% 50%)`;
  wa.style.transform = `translate3d(${(-io(part(p, 0.15, 0.42)) * 120).toFixed(2)}%,-50%,0)`;
  wb.style.transform = `translate3d(${((1 - io(part(p, 0.3, 0.52))) * 120).toFixed(2)}%,-50%,0)`;
  $('#turnLine').style.setProperty('--k', part(p, 0.6, 0.7));
  if (r < 0.5 && !player.open) clip(turnVideo, (all.find((v) => v.featured) ?? all[0])?.loop); else turnVideo.pause();
  const f = Math.round(part(p, 0.4, 0.97) * (FRAMES - 1));
  if (f !== lastFrame && frames[f]?.complete && frames[f].naturalWidth) { lastFrame = f; seqx.drawImage(frames[f], 0, 0, 540, 960); }
});

/* ---------- scene 5: the show ---------- */
const word = $('#show-h span'), title = $('#show-h');
title.setAttribute('aria-label', 'سباعيات');
word.setAttribute('aria-hidden', 'true');
const slabs = Array.from({ length: 6 }, (_, i) => { const s = word.cloneNode(true); s.className = 'slab'; s.style.setProperty('--b', i); return s; });
title.append(...slabs);
ScrollTrigger.create({ trigger: '.show-title', start: 'top 95%', end: 'top 12%', scrub: true, onUpdate: ({ progress: p }) => slabs.forEach((s, i) => { s.style.transform = `translate3d(${((i % 2 ? 1 : -1) * (1 - out(part(p, i * 0.05, 0.75 + i * 0.05))) * 62).toFixed(2)}%,0,0)`; }) });
const tape = $('.show-tape > div');
tape.append(...Array.from({ length: 4 }, () => make('span', { textContent: `سباعيات  ${episodes.map((e) => e.title).join('  ')}  ` })));
let tapeX = 0, tapeOn = false;
seen($('.show-tape'), (v) => { tapeOn = v; });
gsap.ticker.add((t, ms) => { if (!tapeOn) return; tapeX += ((state.motion ? 60 : 0) * ms) / 1000 + lenis.velocity * 0.9; const w = tape.firstElementChild.offsetWidth || 1; tape.style.transform = `translate3d(${(((tapeX % w) + w) % w).toFixed(1)}px,0,0)`; });
$('#showLink').href = contact.instagramWork;
gsap.fromTo('#showPhoto', { clipPath: 'inset(0% 46% 0% 46%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', scrollTrigger: { trigger: '#showPhoto', start: 'top 92%', end: 'top 35%', scrub: 0.5 } });
gsap.fromTo('#showPhoto img', { scale: 1.35 }, { scale: 1.04, ease: 'none', scrollTrigger: { trigger: '#showPhoto', start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
const peek = $('#peek'), peekX = gsap.quickTo(peek, 'x', { duration: 0.5, ease: 'power3' }), peekY = gsap.quickTo(peek, 'y', { duration: 0.5, ease: 'power3' });
$('#episodes').append(...episodes.map((e) => {
  const a = make('a', { href: e.url, target: '_blank', rel: 'noopener' },
    make('b', { textContent: e.title, lang: 'ar', dir: 'auto' }), make('span', { className: 'part', textContent: e.part ?? '' }), make('span', { textContent: `${e.minutes} minutes` }), make('span', { className: 'when', textContent: e.date }), make('span', { className: 'cta', textContent: 'Watch' }));
  const scene = e.scene && scenes.find((s) => s.id === e.scene);
  if (hover && scene) {
    a.addEventListener('pointerenter', () => { peek.classList.add('on'); clip(peek.firstElementChild, `/media/bts/${scene.id}-loop.mp4`); });
    a.addEventListener('pointerleave', () => { peek.classList.remove('on'); peek.firstElementChild.pause(); });
    a.addEventListener('pointermove', (ev) => { const b = $('#show').getBoundingClientRect(); peekX(ev.clientX - b.left); peekY(ev.clientY - b.top); });
  }
  return make('li', {}, a);
}));
if (state.motion) $$('#episodes li').forEach((li, i) => gsap.from(li, { xPercent: i % 2 ? 12 : -12, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 95%' } }));
function buildShow() {
  $('#showExtra').hidden = !extra.length;
  $('#showWall').replaceChildren(...extra.map((v) => card(v, () => extra.filter((x) => x.type !== 'image').map((x) => label(x, 'Sebaeyat')))));
  $$('#showWall li').forEach((li, i) => { if (extra[i].type === 'image') { const b = $('button', li); b.onclick = null; b.disabled = true; } });
}
touchWall($('#showWall'));

/* ---------- scene 6: strips of film from behind the scenes ---------- */
const strips = $('#strips');
let films = [];
function buildStrips() {
  $('#scenes').hidden = !bts.length;
  $$('a[href="#scenes"]').forEach((a) => { a.hidden = !bts.length; });
  if (!bts.length) { strips.replaceChildren(); films = []; return; }
  const rows = Math.min(3, Math.ceil(bts.length / 3));
  films = Array.from({ length: rows }, (_, r) => {
    const items = bts.filter((_, i) => i % rows === r), film = make('div', { className: 'film' });
    const one = () => items.map((v, i) => {
      const f = make('button', { type: 'button', ariaLabel: `Play a clip from behind the scenes, ${v.dur ? `${v.dur} seconds` : 'new'}` }, make('img', { src: v.poster, alt: '', loading: 'lazy', draggable: false }));
      f.style.setProperty('--ratio', v.ratio || 0.5625); f.item = v;
      if ((i + r) % 4 === 1) f.insertAdjacentHTML('beforeend', (v.ratio || 0.5625) < 1
        ? '<svg class="ring" viewBox="0 0 100 178" aria-hidden="true"><path pathLength="1" d="M26 18C50 2 88 14 95 58c7 46-6 102-44 108C14 171 2 128 5 84 8 44 30 12 72 16"/></svg>'
        : '<svg class="ring" viewBox="0 0 178 100" aria-hidden="true"><path pathLength="1" d="M34 14C70 2 150 2 170 34c14 28-22 56-84 60C30 97 2 76 6 48 10 22 52 8 112 12"/></svg>');
      f.append(make('small', { textContent: `${bts.indexOf(v) + 1}A` }));
      return f;
    });
    film.append(...one());
    const strip = make('div', { className: 'strip' }, film);
    return { strip, film, one, items, x: 0, v: 0, dir: r % 2 ? 1 : -1, w: 0, now: null };
  });
  strips.replaceChildren(...films.map((f) => f.strip));
  for (const f of films) { sizeFilm(f); dragFilm(f); }
  $$('.ring', strips).forEach((r) => seen(r, (v) => r.classList.toggle('drawn', v)));
}
function sizeFilm(f) {
  // enough copies to cover the screen twice, so the strip never ends. Copies are for the eye only.
  const n = f.items.length;
  [...f.film.children].slice(n).forEach((c) => c.remove());
  f.w = [...f.film.children].reduce((s, c) => s + c.offsetWidth, 0) || 1;
  const copies = Math.ceil(innerWidth / f.w) + 1;
  for (let i = 0; i < copies; i++) f.film.append(...f.one().map((c) => { c.tabIndex = -1; c.ariaHidden = 'true'; return c; }));
}
function dragFilm(f) {
  let down = null, moved = 0;
  f.strip.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, last: e.clientX }; moved = 0; f.v = 0; });
  addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.last; down.last = e.clientX; moved = Math.max(moved, Math.abs(e.clientX - down.x)); if (moved > 5) { f.x += dx; f.v = dx; f.strip.classList.add('drag'); } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { down = null; f.strip.classList.remove('drag'); f.held = false; });
  f.strip.addEventListener('pointerdown', () => { f.held = true; });
  f.strip.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && moved < 6) player.start(bts.map((v) => label(v, 'Behind the scenes')), b.item.id, b); });
}
let stripsOn = false, tick = 0;
seen(strips, (v) => { stripsOn = v; if (!v) films.forEach((f) => { f.now?.querySelector('video')?.pause(); }); });
gsap.ticker.add((t, ms) => {
  if (!stripsOn) return;
  for (const f of films) {
    if (!f.held) { f.x += (state.motion ? f.dir * 26 * ms / 1000 : 0) + f.v + lenis.velocity * f.dir * 0.5; f.v *= 0.94; }
    f.film.style.transform = `translate3d(${(((f.x % f.w) - f.w) % f.w).toFixed(1)}px,0,0)`;
  }
  if (t - tick < 1.6 || player.open) return;
  tick = t;
  // the frame nearest the middle of each strip comes alive, one per strip and a single one on phones
  films.forEach((f, i) => {
    const b = f.strip.getBoundingClientRect(), up = b.bottom > 80 && b.top < innerHeight - 80 && state.motion && (innerWidth > 820 || i === Math.floor(t / 5) % films.length);
    let best = null, d = 1e9;
    if (up) for (const c of f.film.children) { const r = c.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - innerWidth * (0.35 + 0.15 * i)); if (x < d && c.item.type !== 'image') { d = x; best = c; } }
    if (f.now && f.now !== best) { const v = f.now.querySelector('video'); v?.classList.remove('on'); setTimeout(() => v?.remove(), 500); }
    f.now = best;
    if (best && !best.querySelector('video')) { const v = make('video', { muted: true, loop: true, playsInline: true }); v.onplaying = () => { if (v.videoWidth) v.classList.add('on'); }; best.append(v); clip(v, best.item.loop); }
  });
});

/* ---------- scene 7: skills and the call sheet ---------- */
const skillList = $('#skillList');
const findClip = (id) => [...works.map((w) => ({ id: w.id, d: 'work' })), ...scenes.map((s) => ({ id: s.id, d: 'bts' }))].find((x) => x.id === id);
skillList.append(...skills.map((s) => {
  const c = findClip(s.clip);
  const v = make('video', { muted: true, loop: true, playsInline: true, preload: 'none', poster: c ? `/media/${c.d}/${c.id}.webp` : '' });
  const li = make('li', {}, make('h3', { textContent: s.name }), make('p', { textContent: s.note }), make('div', { className: 'slot' }, v));
  li.video = v; li.src = c && `/media/${c.d}/${c.id}-loop.mp4`;
  return li;
}));
let skillsOn = false, skillNow = null;
seen(skillList, (v) => { skillsOn = v; if (!v) { skillNow?.video.pause(); } });
gsap.ticker.add(() => {
  if (!skillsOn || player.open) return;
  let best, d = 1e9;
  for (const li of skillList.children) { const r = li.getBoundingClientRect(), x = Math.abs(r.top + r.height / 2 - innerHeight * 0.5); if (x < d) { d = x; best = li; } }
  if (best === skillNow) return;
  skillNow?.classList.remove('on'); skillNow?.video.pause();
  skillNow = best; best.classList.add('on'); clip(best.video, best.src);
});
$('#calls').append(...journey.map((j) => make('li', { className: j.now ? 'now' : '' },
  make('span', { className: 'time' }, make('b', { textContent: j.from }), make('i', { textContent: j.to })),
  make('h3', { textContent: j.place, dir: 'auto', lang: letters.test(j.place) ? 'ar' : 'en' }),
  make('div', {}, make('p', { className: 'role', textContent: j.role }), make('p', { textContent: j.note })))));
if (state.motion) $$('#calls li').forEach((li) => gsap.fromTo(li, { '--k': 0 }, { '--k': 1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 88%' } }));

/* ---------- the CV ---------- */
gsap.fromTo('#cvPage', { rotation: 13, yPercent: 24 }, { rotation: -4, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#cv', start: 'top bottom', end: 'center center', scrub: 0.6 } });

/* ---------- contact: the headline leans towards you ---------- */
const lines = $$('#contact-h .l').map((l) => { const t = l.textContent; l.textContent = ''; return [...t].map((c) => l.appendChild(make('span', { textContent: c === ' ' ? '\u00a0' : c }))); });
const contactBox = $('#contact');
let cOn = false, cx = 0.5, cy = 0.5, cIn = false, ct = 0;
seen(contactBox, (v) => { cOn = v; });
contactBox.addEventListener('pointermove', (e) => { const b = contactBox.getBoundingClientRect(); cx = (e.clientX - b.left) / b.width; cy = (e.clientY - b.top) / b.height; cIn = e.pointerType === 'mouse'; });
contactBox.addEventListener('pointerleave', () => { cIn = false; });
const wave = lines.map((l) => l.map(() => 80));
gsap.ticker.add((t, ms) => {
  if (!cOn || (!state.motion && !cIn)) return;
  ct += ms / 1000;
  lines.forEach((l, k) => {
    const at = cIn ? cx : 0.5 + Math.sin(ct * 0.7 + k * 1.4) * 0.55, spread = 0.13;
    const g = l.map((_, i) => Math.exp(-(((i + 0.5) / l.length - at) ** 2) / (2 * spread * spread))), sum = g.reduce((a, b) => a + b, 0) || 1;
    // the widths always add up to the same line length, so nothing around it moves
    const room = l.length * 17;
    l.forEach((s, i) => { const goal = Math.min(125, 62 + (g[i] / Math.max(sum, 1.2)) * room); wave[k][i] += (goal - wave[k][i]) * 0.12; s.style.fontStretch = `${wave[k][i].toFixed(1)}%`; });
  });
});
const social = (name, text, href, lang) => {
  const a = make('a', { href, className: 'social', innerHTML: icon(name) });
  if (/^https/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
  a.append(make('span', { textContent: text, lang: lang ?? 'en' }));
  magnet(a.firstElementChild, 0.3);
  return a;
};
$('#links').append(...[
  ['whatsapp', 'WhatsApp', `https://wa.me/${contact.whatsapp}`],
  ['phone', 'Call', `tel:${contact.phone}`],
  ['mail', 'Email', `mailto:${contact.email}`],
  ['instagram', '@fareeeeees.mp4', contact.instagramWork],
  ['instagram', '@ffaarreesss___', contact.instagram],
  contact.linkedin && ['linkedin', 'LinkedIn', contact.linkedin],
].filter(Boolean).map((l) => make('li', {}, social(...l))));
$('#by').append(make('p', { innerHTML: `by <b lang="ar">${developer.name}</b>` }), ...[
  developer.instagram && ['instagram', 'Instagram', developer.instagram],
  ['gmail', 'Gmail', `mailto:${developer.email}`],
].filter(Boolean).map(([n, t, h]) => { const a = make('a', { href: h, ariaLabel: `${developer.name}, ${t}`, innerHTML: icon(n) }); if (/^https/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } return a; }));

/* ---------- the focus scale: a lens barrel at the bottom edge that turns as you scroll ---------- */
const scale = $('#scale'), ticks = $('#ticks');
const stops = [['#meet', 'Both sides'], ['#work', 'Work'], ['#turn', 'Flip'], ['#show', 'سباعيات'], ['#scenes', 'Behind the scenes'], ['#skills', 'Skills'], ['#path', 'Path'], ['#cv', 'CV'], ['#contact', 'Contact']];
const STEP = 150;
const nav = $$('.top nav a');
ticks.append(...stops.map(([id, name], i) => { const b = make('button', { type: 'button', tabIndex: -1, textContent: name, lang: letters.test(name) ? 'ar' : 'en' }); b.style.left = `${i * STEP}px`; b.dataset.to = id; return b; }));
let marks = [], scaleX = 0, grabbed = null;
const measure = () => { marks = stops.map(([id]) => { const el = $(id); return el && !el.hidden ? el.getBoundingClientRect().top + scrollY : null; }); marks.forEach((m, i) => { if (m == null) marks[i] = marks[i + 1] ?? marks[i - 1]; }); };
const posAt = (y) => { let i = 0; while (i < marks.length - 1 && y >= marks[i + 1]) i++; return i + (i < marks.length - 1 ? part(y, marks[i], marks[i + 1]) : 0); };
const yAt = (pos) => { const i = clamp(Math.floor(pos), 0, marks.length - 2); return marks[i] + (marks[i + 1] - marks[i]) * clamp(pos - i); };
let onNow = -1;
gsap.ticker.add(() => {
  if (!marks.length) return;
  const y = scrollY + innerHeight * 0.4, pos = scrollY < 10 ? 0 : posAt(y);
  scaleX += ((grabbed ? grabbed.pos : pos) - scaleX) * 0.18;
  ticks.style.transform = `translate3d(${(-scaleX * STEP).toFixed(1)}px,0,0)`;
  const now = Math.floor(scaleX + 0.04), at = Math.floor(pos + 0.001);
  if (now !== scale.now) { scale.now = now; [...ticks.children].forEach((b, i) => b.classList.toggle('on', i === now)); }
  if (at !== onNow) { onNow = at; nav.forEach((a) => a.toggleAttribute('aria-current', a.hash === stops[at][0])); }
});
scale.addEventListener('pointerdown', (e) => { grabbed = { x: e.clientX, from: scaleX, pos: scaleX, moved: 0 }; scale.setPointerCapture(e.pointerId); });
scale.addEventListener('pointermove', (e) => {
  if (!grabbed) return;
  grabbed.moved = Math.max(grabbed.moved, Math.abs(e.clientX - grabbed.x));
  if (grabbed.moved < 5) return;
  grabbed.pos = clamp(grabbed.from - (e.clientX - grabbed.x) / STEP, 0, stops.length - 1);
  lenis.scrollTo(Math.max(0, yAt(grabbed.pos)), { immediate: true });
});
const drop = (e) => {
  if (!grabbed) return;
  const tap = grabbed.moved < 5; grabbed = null;
  if (tap) { const b = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.dataset?.to); if (b) go(b.dataset.to); }
};
scale.addEventListener('pointerup', drop); scale.addEventListener('pointercancel', () => { grabbed = null; });
const head = $('.top');
lenis.on('scroll', ({ direction }) => {
  head.classList.toggle('solid', scrollY > innerHeight * 0.9);
  if (scrollY < innerHeight) head.classList.remove('away'); else if (direction) head.classList.toggle('away', direction > 0);
});

/* ---------- Drive has the last word ---------- */
magnet(flipper, 0.25); $$('.btn').forEach((b) => magnet(b, 0.18));
function refreshClips() { rush.on = -1; skillNow = null; }
function build() { buildRushes(); buildWall(); buildShow(); buildStrips(); requestAnimationFrame(() => { ScrollTrigger.refresh(); measure(); }); }
build();
const everything = () => [...all, ...extra, ...bts.map((v) => label(v, 'Behind the scenes'))];
function openLink() {
  const id = location.hash.match(/^#v=([\w-]+)$/)?.[1];
  if (!id || player.open) return true;
  const group = [all, bts.map((v) => label(v, 'Behind the scenes')), extra].find((g) => g.some((v) => v.id === id));
  if (group) player.start(group, id);
  return !!group;
}
let opened = deep && openLink();
addEventListener('hashchange', openLink);
const sign = () => everything().map((v) => `${v.id}${v.client}${v.title}`).join();
$('#wallNote').textContent = '';
readDrive().then((live) => {
  if (!live) return; // Drive did not answer: the prepared work stays up
  const before = sign();
  all = merge('work', works, live.work); bts = merge('bts', scenes, live.scenes); extra = merge('show', [], live.show);
  if (sign() !== before) build();
  if (deep && !opened) opened = openLink();
});

let vw = innerWidth;
addEventListener('resize', () => { if (innerWidth === vw) return; vw = innerWidth; fitNames(); drawRush(true); films.forEach(sizeFilm); });
new ResizeObserver(measure).observe(document.body);
document.fonts?.ready.then(() => { fitNames(); drawRush(true); ScrollTrigger.refresh(); measure(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) $$('main video').forEach((v) => v.pause()); else refreshClips(); });
if (location.hash.length > 1 && !deep) addEventListener('load', () => setTimeout(() => { const el = $(location.hash); if (el) lenis.scrollTo(el, { immediate: true, force: true }); }, 200));
