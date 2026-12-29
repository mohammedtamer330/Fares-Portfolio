import gsap from 'gsap';
import { $, make, clamp, seen, state, reel, clip, still } from './util.js';
import { skills } from './site.js';
import { nameOf } from './player.js';

/* Five words on one side, the proof on the other: a clip and two more frames of the same skill, never underneath the type.
   Each clip wears the tool of its trade: a focus box, a timeline, story bars, a clapper, a sound meter. */
const tools = { focus: 4, cut: 4, stack: 3, slate: 2, bounce: 6 };

export function createSkills({ lenis, player, group }) {
  const box = $('#skills'), list = $('#skillList'), proofs = $('#proofs');
  const items = skills.map((s, i) => {
    const dir = (id) => (group('work').some((v) => v.id === id) ? 'work' : 'bts'), d = dir(s.clip), v = reel();
    const main = make('button', { type: 'button', className: 'frame main', ariaLabel: `Watch the clip behind ${s.name}` }, still(`/media/${d}/${s.clip}.webp`), v, make('span', { className: `tool ${s.enter}-tool` }, ...Array.from({ length: tools[s.enter] }, () => make('i'))));
    const word = make('button', { type: 'button', textContent: s.name }), link = make('button', { type: 'button', className: 'link' });
    const li = make('li', {}, make('h3', {}, word), make('div', { className: 'note' }, make('div', {}, make('p', { textContent: s.note }), link)));
    const proof = make('div', { className: `proof ${s.enter}` }, ...s.stills.map((f, n) => make('span', { className: `frame side s${n}` }, still(`/media/${f}.webp`))), main);
    const open = (e) => { const g = group(d); if (g.some((x) => x.id === s.clip)) player.start(g, s.clip, e.currentTarget === main ? main : null); };
    main.onclick = open; link.onclick = open;
    word.onclick = () => lenis.scrollTo(box.getBoundingClientRect().top + scrollY + (box.offsetHeight - innerHeight) * ((i + 0.5) / skills.length), { duration: 0.8 });
    const tell = () => { const x = group(d).find((n) => n.id === s.clip); link.hidden = !x; link.textContent = x ? (x.client ? `Watch “${nameOf(x)}” for ${x.client}` : 'Watch it from behind the scenes') : ''; };
    tell(); list.append(li); proofs.append(proof);
    return { li, proof, video: v, src: `/media/${d}/${s.clip}-loop.mp4`, tell, set: (is) => { li.classList.toggle('on', is); proof.classList.toggle('on', is); main.tabIndex = is ? 0 : -1; link.tabIndex = is ? 0 : -1; } };
  });
  box.style.setProperty('--n', skills.length); items.forEach((x) => x.set(false));
  let on = false, now = null;
  seen(box, (v) => { on = v; if (!v) now?.video.pause(); });
  gsap.ticker.add(() => {
    if (!on || player.open) return;
    const b = box.getBoundingClientRect(), best = items[clamp(Math.floor((-b.top / Math.max(1, b.height - innerHeight)) * items.length), 0, items.length - 1)];
    if (best === now) return;
    now?.set(false); now?.video.pause();
    now = best; best.set(true); if (state.motion) clip(best.video, best.src);
  });
  return { wake: () => { now?.set(false); now = null; }, tell: () => items.forEach((x) => x.tell()) };
}
