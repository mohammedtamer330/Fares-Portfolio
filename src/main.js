import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/readex-pro';
import '@fontsource/lalezar/arabic.css';
import '@fontsource/lalezar/latin.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import Lenis from 'lenis';
import { $, $$, make, clamp, part, io, out, letters, magnet, root, seen, state, store } from './util.js';
import { works, scenes } from './works.js';
import { episodes as builtIn, journey } from './site.js';
import { merge, mergeEpisodes, readDrive, slug } from './drive.js';
import { createLens } from './lens.js';
import { playIntro } from './intro.js';
import { createPlayer } from './player.js';
import { createRushes, createWall } from './work.js';
import { createTurn } from './turn.js';
import { createShow } from './show.js';
import { createScenes } from './scenes.js';
import { createSkills } from './skills.js';
import { createOutro } from './outro.js';
import { createRope } from './rope.js';
import { createNav } from './nav.js';

gsap.registerPlugin(ScrollTrigger, Flip);
ScrollTrigger.config({ ignoreMobileResize: true });
const lenis = new Lenis({ lerp: 0.11, anchors: false });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- motion: on for everyone, with a switch that stays where you leave it ---------- */
const motionBtn = $('#motion');
function setMotion(on) {
  state.motion = on; store.set('motion', on ? 'on' : 'off');
  root.classList.toggle('still', !on);
  lenis.options.smoothWheel = on;
  motionBtn.setAttribute('aria-pressed', on);
  motionBtn.lastElementChild.textContent = on ? 'Motion on' : 'Motion off';
  if (!on) $$('main video').forEach((v) => v.pause());
}
setMotion(state.motion);
motionBtn.onclick = () => { setMotion(!state.motion); wake(); requestAnimationFrame(() => { ScrollTrigger.refresh(); nav.measure(); }); };

/* ---------- the parts ---------- */
// the show's key art sits in the same Drive folder as the clips, but it is not behind the scenes
const posters = new Set(['1oP3CWubtJFDdG-pU3Zc27Bp2Ogde6Or1']);
let all = merge('work', works), bts = merge('bts', scenes), extra = [], episodes = mergeEpisodes(builtIn, null);
const player = createPlayer({ el: $('#player'), onOpen: () => { state.busy = true; lenis.stop(); $$('main video').forEach((v) => v.pause()); }, onClose: () => { state.busy = false; lenis.start(); wake(); } });
const nav = createNav({ lenis });
const rushes = createRushes({ lenis, player }), wall = createWall({ player });
const pick = () => { const f = all.filter((v) => v.featured); return (f.length >= 3 ? f : all).slice(0, 6); };
createTurn({ player, rear: () => pick()[0]?.loop });
const show = createShow({ lenis, player }), film = createScenes({ lenis, player });
const skillsPart = createSkills({ lenis, player, group: (d) => (d === 'work' ? all : film.group().length ? film.group() : bts) });
createOutro({ lenis });
createRope({ lenis });
function wake() { rushes.wake(); skillsPart.wake(); }

/* ---------- the opening and the lens ---------- */
const set = $('#set'), hero = $('.hero'), flipper = $('#flipper');
const lens = createLens({ set, canvas: $('#glass'), layers: $('#layers'), state });
const point = (e) => {
  const b = set.getBoundingClientRect();
  state.px = e.clientX - b.left; state.py = e.clientY - b.top; state.last = gsap.ticker.time;
  state.toX = (state.px / b.width - 0.5) * 2; state.toY = (state.py / b.height - 0.5) * 2;
};
set.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { state.pointer = true; point(e); } });
set.addEventListener('pointerleave', () => { state.pointer = false; });
// a finger on the picture takes the lens with it. Sideways it is the lens, up and down it is still the page
set.addEventListener('touchstart', (e) => { if (e.target.closest('button')) return; state.touching = true; point(e.touches[0]); }, { passive: true });
set.addEventListener('touchmove', (e) => { if (state.touching) point(e.touches[0]); }, { passive: true });
for (const n of ['touchend', 'touchcancel']) set.addEventListener(n, () => { state.touching = false; state.last = gsap.ticker.time; }, { passive: true });
flipper.onclick = () => {
  const on = state.open < 0.5;
  state.open = on ? 1 : 0;
  flipper.setAttribute('aria-pressed', on); flipper.textContent = on ? 'Back behind the camera' : 'See the other side';
  set.classList.toggle('flipped', on);
};
let heroOn = true, drift = 0, staged = false, warm = 0;
seen(hero, (v) => { heroOn = v; });
const enter = { grow: 0, man: 30, back: 40 };
gsap.ticker.add((t, ms) => {
  if (!heroOn) return;
  // behind the opening it is drawn once, to have everything loaded, and then waits for its cue
  if (!staged && (!lens.live || warm++)) return;
  if (!state.pointer && !state.touching && state.motion) { drift += ms / 1000; state.toX = Math.sin(drift * 0.35) * 0.7; state.toY = Math.cos(drift * 0.28) * 0.45; }
  state.parX += ((state.toX ?? 0) - state.parX) * 0.05; state.parY += ((state.toY ?? 0) - state.parY) * 0.05;
  const p = clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
  state.zoom = 1 + io(p) * 0.45; state.dim = part(p, 0.45, 0.98);
  state.grow = enter.grow * (1 - out(part(p, 0, 0.4)));
  state.focusMan = enter.man + part(p, 0.15, 0.9) * 26; state.focusBack = enter.back + part(p, 0, 0.6) * 18;
  set.style.setProperty('--gone', part(p, 0.05, 0.35));
  lens.frame(t);
});
function reveal() {
  staged = true;
  state.t0 = gsap.ticker.time + 1.6;
  root.classList.remove('opening'); root.classList.add('ready');
  gsap.timeline()
    .to(enter, { back: 0, duration: 1.1, ease: 'power2.out' }, 0)
    .to(enter, { man: 0, duration: 1.3, ease: 'power2.inOut' }, 0.15)
    .to(enter, { grow: 1, duration: 1.3, ease: 'back.out(1.5)' }, 0.9)
    .fromTo('.says > *', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.1, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.7);
}
const wanted = () => location.pathname.match(/^\/w\/([\w-]+)\/?$/)?.[1] ?? location.hash.match(/^#v=([\w-]+)$/)?.[1];
const deep = !!wanted();
const skipIntro = deep || location.hash.length > 1 || !state.motion; // it plays every time the front page is opened
// after a refresh further down, the browser would put the page back there, behind the opening
const top = () => { scrollTo(0, 0); lenis.scrollTo(0, { immediate: true, force: true }); };
if (!skipIntro) { ScrollTrigger.clearScrollMemory('manual'); top(); if (document.readyState !== 'complete') addEventListener('load', top, { once: true }); }
const lensReady = lens.start().catch(() => { set.classList.add('plain'); });
if (skipIntro) { root.classList.remove('opening'); $('#intro').remove(); lensReady.then(reveal); } else {
  lenis.stop();
  playIntro({
    root: $('#intro'), canvas: $('#introCanvas'), word: $('#introWord'), code: $('#introCode'), skip: $('#introSkip'),
    target: () => { const b = $('#wFares').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; },
    onReveal: () => { top(); enter.back = 0; reveal(); },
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
  trigger: '#line', start: 'top 80%', end: 'top -12%', scrub: true,
  onUpdate: ({ progress: p }) => bigWords.forEach((w, i) => {
    const k = part(p, (i / bigWords.length) * 0.8, (i / bigWords.length) * 0.8 + 0.2);
    w.style.opacity = 0.1 + 0.9 * k; w.style.filter = k > 0.98 ? 'none' : `blur(${((1 - k) * 9).toFixed(1)}px)`;
  }),
});
if (state.motion) {
  for (const h of $$('.head h2, .sheet-head h2, .cv h2')) {
    const words = split(h);
    gsap.fromTo(words, { opacity: 0, filter: 'blur(22px)', scale: 1.12 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 1, stagger: 0.12, ease: 'power3.out', clearProps: 'filter,transform', scrollTrigger: { trigger: h, start: 'top 86%' } });
  }
  gsap.utils.toArray('.say > span, .head p, .show-intro > div > *, .cv-text > p, .cv-text .row').forEach((n) => gsap.from(n, { y: 34, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: n, start: 'top 90%' } }));
  // the type does what it says: the degree is marked, "bigger" gets bigger, and the last line opens like a door
  gsap.fromTo('.say.one strong', { yPercent: 60, opacity: 0, fontStretch: '62%' }, { yPercent: 0, opacity: 1, fontStretch: '108%', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.say.one', start: 'top 82%' } });
  $$('.say mark').forEach((m, k) => gsap.fromTo(m, { backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%', duration: 0.8, delay: k * 0.45, ease: 'power3.inOut', scrollTrigger: { trigger: '.say.two', start: 'top 72%' } }));
  $$('.next .grow').forEach((g) => gsap.fromTo(g, { fontStretch: '62%', fontWeight: 500 }, { fontStretch: '125%', fontWeight: 900, ease: 'none', scrollTrigger: { trigger: g, start: 'top 88%', end: 'top 42%', scrub: 0.3 } }));
  gsap.fromTo('.next .door', { rotationY: 82, opacity: 0.2, transformPerspective: 1600, transformOrigin: '0% 50%' }, { rotationY: 0, opacity: 1, ease: 'back.out(1.6)', duration: 1.2, scrollTrigger: { trigger: '.next .door', start: 'top 80%' } });
  for (const f of $$('.shot')) {
    gsap.fromTo(f, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut', scrollTrigger: { trigger: f, start: 'top 84%' } });
    gsap.fromTo(f, { y: () => innerHeight * f.dataset.drift }, { y: () => -innerHeight * f.dataset.drift, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
    gsap.fromTo($('img', f), { scale: 1.25 }, { scale: 1.02, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
  }
}

/* ---------- the call sheet and the CV ---------- */
$('#calls').append(...journey.map((j) => make('li', { className: j.now ? 'now' : '' },
  make('span', { className: 'time' }, make('b', { textContent: j.from }), make('i', { textContent: j.to })),
  make('h3', { textContent: j.place, dir: 'auto', lang: letters.test(j.place) ? 'ar' : 'en' }),
  make('div', {}, make('p', { className: 'role', textContent: j.role }), make('p', { textContent: j.note })))));
if (state.motion) $$('#calls li').forEach((li) => gsap.fromTo(li, { '--k': 0 }, { '--k': 1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 88%' } }));
gsap.fromTo('#cvPage', { rotation: 13, yPercent: 24 }, { rotation: -4, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#cv', start: 'top bottom', end: 'center center', scrub: 0.6 } });
magnet(flipper, 0.25); $$('.btn').forEach((b) => magnet(b, 0.18));

/* ---------- Drive has the last word ---------- */
const settle = () => requestAnimationFrame(() => { ScrollTrigger.refresh(); nav.measure(); });
const sign = { work: '', bts: '', show: '' };
function build() {
  const now = { work: JSON.stringify(all.map((v) => [v.id, v.client, v.title])), bts: JSON.stringify(bts.map((v) => [v.id, v.folder])), show: JSON.stringify([episodes, extra.map((v) => v.id)]) };
  if (now.work !== sign.work) { rushes.build(pick()); wall.build(all); }
  if (now.bts !== sign.bts) film.build(bts);
  if (now.show !== sign.show) show.build(episodes, extra);
  Object.assign(sign, now); skillsPart.tell(); settle();
}
build();
function openLink() {
  const id = wanted(); if (!id || player.open) return true;
  const is = (v) => v.id === id || slug(v) === id, group = [all, film.group(), extra].find((g) => g.some(is));
  if (group) player.start(group, group.find(is).id);
  return !!group;
}
let opened = deep && openLink();
addEventListener('hashchange', openLink);
readDrive().then((live) => {
  if (live) { // no answer: the prepared work stays up
    all = merge('work', works, live.work); bts = merge('bts', scenes, live.scenes).filter((v) => !posters.has(v.id) && !live.episodes?.some((e) => e.cover === v.id)); extra = merge('show', [], live.show); episodes = mergeEpisodes(builtIn, live.episodes);
    build();
  }
  if (deep && !opened) { opened = openLink(); if (!opened) history.replaceState(null, '', '/'); }
});

let vw = innerWidth;
addEventListener('resize', () => { if (innerWidth === vw) return; vw = innerWidth; rushes.fit(); film.size(); });
new ResizeObserver(nav.measure).observe(document.body);
document.fonts?.ready.then(() => { rushes.fit(); settle(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) $$('main video').forEach((v) => v.pause()); else wake(); });
if (location.hash.length > 1 && !deep) addEventListener('load', () => setTimeout(() => { const el = $(location.hash); if (el) lenis.scrollTo(el, { immediate: true, force: true }); }, 200));
