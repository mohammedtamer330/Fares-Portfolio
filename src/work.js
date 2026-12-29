import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { $, $$, make, clamp, part, io, out, hover, letters, seen, state, reel, clip, still, minutes } from './util.js';
import { nameOf } from './player.js';

/* ---------- featured projects run through the gate, each one cut to the next in its own way ---------- */
const BANDS = 5, CUTS = ['bands', 'whip', 'punch', 'doors', 'iris'], RUN = 0.86;
export function createRushes({ lenis, player }) {
  const gate = $('#gate'), rushes = $('#rushes'), stage = $('#rushStage'), nameBox = $('#rushName'), bits = $('#bits'), dots = $('#rushDots');
  let list = [], cur = 0, on = -1, visible = false, screen;
  const top = () => rushes.getBoundingClientRect().top + scrollY, run = () => rushes.offsetHeight - innerHeight;
  const goTo = (i, duration = 0.9) => lenis.scrollTo(top() + ((clamp(i, 0, list.length - 1) + 0.5) / list.length) * run(), { duration, easing: (x) => 1 - (1 - x) ** 4 });

  function build(items) {
    list = items;
    rushes.hidden = !list.length;
    rushes.style.setProperty('--n', list.length * RUN);
    gate.replaceChildren(...list.map((v, i) => {
      const card = make('div', { className: 'reel' }); card.cut = CUTS[i % CUTS.length];
      for (let b = 0; b < BANDS; b++) { const n = make('i'); n.style.cssText = `--b:${b};background-image:url("${v.poster}")`; card.append(n); }
      return card;
    }), screen = reel());
    nameBox.replaceChildren(...list.map((v) => { const n = v.client || nameOf(v); return make('span', { className: letters.test(n) ? 'ar' : '' }, ...(n.length > 22 ? [n.slice(0, 20)] : n.split(' ')).map((w) => make('b', { textContent: w }))); }));
    bits.replaceChildren(...list.map((v) => make('div', { className: 'pair' }, ...(v.ready ? ['a', 'b'].map((k) => still(`/media/work/${v.id}-${k}.webp`, { width: 480, height: 853 })) : []))));
    dots.replaceChildren(...list.map((v, i) => { const b = make('button', { type: 'button', ariaLabel: `Go to ${v.client || nameOf(v)}` }); b.onclick = () => goTo(i); return make('li', {}, b); }));
    on = -1; fit(); draw(true);
  }
  function fit() {
    const w = nameBox.clientWidth, h = nameBox.clientHeight;
    for (const s of nameBox.children) { s.style.fontSize = '100px'; s.style.fontSize = `${Math.min(w / s.offsetWidth, h / s.offsetHeight) * 98}px`; }
  }
  // how a card looks part of the way in (k from 0 to 1) and part of the way out (g from 0 to 1)
  function pose(card, k, g, W) {
    const s = card.style; let clipPath = 'none', transform = 'none', filter = 'none';
    const bands = card.cut === 'bands' && k < 1, leave = card.leaves === 'bands' && g > 0;
    [...card.children].forEach((b, j) => {
      const dir = j % 2 ? 1 : -1, lag = 1 + j * 0.16, off = bands ? dir * (1 - k) * lag : leave ? -dir * g * lag : 0;
      b.style.transform = `translate3d(${(off * W * 0.8).toFixed(1)}px,0,0) scaleX(${(1 + Math.min(1, Math.abs(off) * 2) * 0.35).toFixed(3)})`;
    });
    if (k < 1 && !bands) {
      if (card.cut === 'whip') { transform = `translate3d(${((1 - k) * W * 0.9).toFixed(1)}px,0,0) skewX(${(-(1 - k) * 24).toFixed(1)}deg) scaleX(${(1 + (1 - k) * 0.7).toFixed(3)})`; filter = `blur(${((1 - k) * 9).toFixed(1)}px)`; }
      if (card.cut === 'punch') { transform = `scale(${(1.9 - 0.9 * k).toFixed(3)})`; clipPath = `inset(${(50 * (1 - k)).toFixed(2)}% 0)`; }
      if (card.cut === 'doors') { clipPath = `inset(0 ${(50 * (1 - k)).toFixed(2)}%)`; transform = `scale(${(1.18 - 0.18 * k).toFixed(3)})`; }
      if (card.cut === 'iris') { clipPath = `circle(${(k * 60).toFixed(2)}% at 50% 46%)`; transform = `scale(${(1.25 - 0.25 * k).toFixed(3)})`; }
    } else if (g > 0 && !leave) {
      if (card.leaves === 'whip') { transform = `translate3d(${(-g * W * 0.9).toFixed(1)}px,0,0) skewX(${(-g * 24).toFixed(1)}deg)`; filter = `blur(${(g * 9).toFixed(1)}px)`; } else transform = `scale(${(1 - g * 0.12).toFixed(3)})`;
    }
    s.clipPath = clipPath; s.transform = transform; s.filter = filter;
  }
  function draw(force) {
    const n = list.length; if (!n) return;
    const x = cur, W = innerWidth;
    [...gate.children].slice(0, n).forEach((card, i) => {
      const d = x - (i + 0.5); // minus half to half: this project's own stretch of scroll
      const k = i === 0 ? 1 : io(part(d, -0.6, -0.34)), g = i === n - 1 ? 0 : io(part(d, 0.4, 0.66));
      const show = state.motion ? k > 0 && g < 1 : i === clamp(Math.floor(x), 0, n - 1);
      card.leaves = CUTS[(i + 1) % CUTS.length];
      card.style.visibility = show ? 'visible' : 'hidden';
      if (show) pose(card, state.motion ? k : 1, state.motion ? g : 0, W);
      const name = nameBox.children[i], pair = bits.children[i];
      const y = (1 - io(part(d, -0.56, -0.32))) * (i ? 1 : 0) - (i < n - 1 ? io(part(d, 0.38, 0.62)) : 0);
      name.style.visibility = Math.abs(y) < 1 ? 'visible' : 'hidden';
      name.style.transform = `translate3d(${(-d * 5).toFixed(2)}%,${(y * 110).toFixed(2)}%,0)`;
      [...pair.children].forEach((img, j) => {
        const r = out(part(d, (i ? -0.42 : -0.9) + j * 0.08, -0.14 + j * 0.08 - (i ? 0 : 0.5))) * (1 - (i < n - 1 ? part(d, 0.34, 0.5) : 0));
        img.style.clipPath = `inset(${j ? (1 - r) * 100 : 0}% 0 ${j ? 0 : (1 - r) * 100}% 0)`;
        img.style.transform = `translate3d(0,${((j ? 1 : -1) * d * 26).toFixed(1)}%,0)`;
      });
    });
    const now = clamp(Math.floor(x), 0, n - 1), v = list[now];
    const settled = Math.abs(x - (now + 0.5)) < 0.36 || (now === 0 && x < 0.86) || (now === n - 1 && x > n - 0.86);
    if (now !== on || force) {
      on = now;
      $('#rushTitle').textContent = nameOf(v); $('#rushTitle').dir = 'auto'; $('#rushClient').textContent = [v.client, v.kind].filter(Boolean).join(', ');
      [...dots.children].forEach((d, i) => d.firstChild.setAttribute('aria-current', i === now));
    }
    const playing = settled && visible && !player.open && state.motion;
    screen.classList.toggle('shown', playing && screen.dataset.src === v.loop);
    if (playing) clip(screen, v.loop); else screen.pause();
  }
  const watch = () => player.start(list, list[on].id, gate);
  $('#rushOpen').onclick = watch;
  // a sideways swipe or drag is a cut to the next project, a tap opens the one on screen
  let from = null, moved = 0;
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; from = { x: e.clientX, y: e.clientY }; moved = 0; });
  stage.addEventListener('pointermove', (e) => { if (!from) return; moved = e.clientX - from.x; if (Math.abs(moved) > 6) gate.style.setProperty('--pull', `${(moved * 0.14).toFixed(1)}px`); });
  const end = (e) => {
    if (!from) return; from = null; gsap.to(gate, { '--pull': '0px', duration: 0.5, ease: 'expo.out' });
    if (Math.abs(moved) > 46) goTo(on - Math.sign(moved), 0.7);
    else if (e.type === 'pointerup' && Math.abs(moved) < 6 && e.target.closest('#gate')) watch();
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end); stage.addEventListener('pointerleave', end);
  seen(rushes, (v) => { visible = v; if (!v) screen?.pause(); });
  gsap.ticker.add(() => {
    if (!visible) return;
    const goal = clamp((scrollY - top()) / Math.max(1, run())) * list.length;
    cur += (goal - cur) * (Math.abs(goal - cur) > 1.5 ? 1 : 0.17);
    draw();
  });
  return { build, fit: () => { fit(); draw(true); }, wake: () => { on = -1; } };
}

/* ---------- a wall of videos: hover plays on a computer, the one in the middle plays on a phone ---------- */
export function card(v, list, player) {
  const pic = make('span', { className: 'pic' }, still(v.poster, { width: 720, height: Math.round(720 / (v.ratio || 0.5625)) }));
  if (v.ratio > 1) pic.classList.add('wide');
  if (v.fresh) pic.append(make('em', { textContent: 'New' }));
  const title = nameOf(v), small = [v.client !== title && v.client, v.dur && minutes(v.dur)].filter(Boolean).join(', ');
  const b = make('button', { type: 'button' }, pic, make('span', { className: 'cap' }, make('b', { textContent: title, dir: 'auto' }), make('small', { textContent: small, dir: 'auto' })));
  let video;
  const play = (on) => {
    if (on && state.motion && v.loop) { if (!video) { video = reel(); pic.append(video); } clip(video, v.loop); } else { video?.classList.remove('on'); video?.pause(); }
  };
  if (hover) { b.addEventListener('pointerenter', () => play(true)); b.addEventListener('pointerleave', () => play(false)); b.addEventListener('focus', () => play(true)); b.addEventListener('blur', () => play(false)); }
  b.onclick = () => player.start(list(), v.id, pic);
  const li = make('li', {}, make('div', { className: 'card' }, b));
  li.dataset.id = v.id; li.dataset.client = v.client ?? ''; li.play = play;
  return li;
}
export function touchWall(list) {
  if (hover) return;
  let t;
  const run = () => { const b = list.getBoundingClientRect(), c = b.left + b.width / 2; let best, d = 1e9; for (const li of list.children) { const r = li.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - c); if (!li.hidden && x < d) { d = x; best = li; } } [...list.children].forEach((li) => { const on = li === best && b.top < innerHeight * 0.8 && b.bottom > innerHeight * 0.2; li.classList.toggle('mid', li === best); li.play?.(on); }); };
  list.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(run, 140); }, { passive: true });
  new IntersectionObserver(run, { threshold: [0.2, 0.6] }).observe(list);
}

export function createWall({ player }) {
  const wall = $('#wall'), filters = $('#filters'), speeds = [0, -0.34, 0.16, -0.2];
  let all = [], filter = '', on = false;
  const shown = () => all.filter((v) => !filter || v.client === filter);
  function apply() {
    let n = 0;
    for (const li of wall.children) { li.hidden = !!filter && li.dataset.client !== filter; if (!li.hidden) li.style.setProperty('--i', n++); }
    $('#wallNote').textContent = all.length ? '' : 'New work is on its way. Follow the Instagram links below in the meantime.';
  }
  function choose(c, b) {
    if (c === filter) return;
    filter = c;
    const s = Flip.getState([...wall.children]);
    $$('button', filters).forEach((x) => x.setAttribute('aria-pressed', x === b));
    b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    apply(); wall.scrollTo({ left: 0 });
    if (!state.motion) return ScrollTrigger.refresh();
    // the ones that stay move over, the ones that arrive are cut in from the middle
    Flip.from(s, { duration: 0.65, ease: 'expo.inOut', absolute: innerWidth > 820, onEnter: (els) => gsap.fromTo(els.map((x) => $('.pic', x)), { clipPath: 'inset(50% 0)' }, { clipPath: 'inset(0% 0)', duration: 0.5, stagger: 0.04, ease: 'expo.out', clearProps: 'clipPath' }), onLeave: (els) => gsap.to(els, { opacity: 0, duration: 0.18 }), onComplete: () => { gsap.set(wall.children, { clearProps: 'all' }); apply(); ScrollTrigger.refresh(); } });
  }
  function build(items) {
    all = items;
    wall.replaceChildren(...all.map((v) => card(v, shown, player)));
    // as many columns as leaves the last row closest to full
    wall.style.setProperty('--cols', [4, 5, 3].sort((a, b) => (a - (all.length % a || a) + (a === 3 ? 1.5 : 0)) - (b - (all.length % b || b) + (b === 3 ? 1.5 : 0)))[0]);
    const clients = [...new Set(all.map((v) => v.client).filter(Boolean))];
    if (filter && !clients.includes(filter)) filter = '';
    filters.replaceChildren(...['', ...clients].map((c) => {
      const b = make('button', { type: 'button', ariaPressed: String(filter === c) }, make('span', { textContent: c || 'All', dir: 'auto' }), make('sup', { textContent: all.filter((v) => !c || v.client === c).length }));
      b.onclick = () => choose(c, b);
      return b;
    }));
    filters.hidden = clients.length < 2;
    apply();
  }
  // each column drifts at its own pace
  gsap.ticker.add(() => {
    if (!on || innerWidth <= 820) return;
    const b = wall.getBoundingClientRect(), mid = (innerHeight / 2 - b.top - b.height / 2) / innerHeight, cols = getComputedStyle(wall).gridTemplateColumns.split(' ').length;
    for (const li of wall.children) if (!li.hidden) li.firstChild.style.transform = state.motion ? `translate3d(0,${(mid * speeds[(li.style.getPropertyValue('--i') || 0) % cols % 4] * 170).toFixed(1)}px,0)` : 'none';
  });
  seen(wall, (v) => { on = v; if (!v) [...wall.children].forEach((li) => li.play?.(false)); });
  touchWall(wall);
  return { build };
}
