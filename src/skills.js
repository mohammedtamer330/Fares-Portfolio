import gsap from 'gsap';
import { $, make, seen, state, reel, clip, still } from './util.js';
import { skills } from './site.js';
import { nameOf } from './player.js';

/* Five words. The one in the middle of the screen opens up and shows its proof: a clip and two more frames of the same skill. */
export function createSkills({ player, group }) {
  const list = $('#skillList');
  list.append(...skills.map((s) => {
    const dir = (id) => (group('work').some((v) => v.id === id) ? 'work' : 'bts'), d = dir(s.clip), v = reel();
    const main = make('button', { type: 'button', className: 'frame main', ariaLabel: `Watch the clip behind ${s.name}` }, still(`/media/${d}/${s.clip}.webp`), v);
    const link = make('button', { type: 'button', className: 'link' });
    const li = make('li', { className: s.enter }, make('h3', { textContent: s.name }), make('div', { className: 'note' }, make('p', { textContent: s.note }), link),
      make('div', { className: 'proof' }, ...s.stills.map((f, i) => make('span', { className: `frame side s${i}` }, still(`/media/${f}.webp`))), main));
    const open = (e) => { const g = group(d); if (g.some((x) => x.id === s.clip)) player.start(g, s.clip, e.currentTarget === main ? main : null); };
    main.onclick = open; link.onclick = open;
    Object.assign(li, { video: v, src: `/media/${d}/${s.clip}-loop.mp4`, tell: () => { const x = group(d).find((n) => n.id === s.clip); link.hidden = !x; link.textContent = x ? (x.client ? `Watch “${nameOf(x)}” for ${x.client}` : 'Watch it from behind the scenes') : ''; } });
    li.tell();
    return li;
  }));
  let on = false, now = null;
  seen(list, (v) => { on = v; if (!v) now?.video.pause(); });
  gsap.ticker.add(() => {
    if (!on || player.open) return;
    let best, d = 1e9;
    for (const li of list.children) { const r = li.getBoundingClientRect(), x = Math.abs(r.top + r.height / 2 - innerHeight * 0.5); if (x < d) { d = x; best = li; } }
    if (best === now) return;
    now?.classList.remove('on'); now?.video.pause();
    now = best; best.classList.add('on'); clip(best.video, best.src);
  });
  return { wake: () => { now?.classList.remove('on'); now = null; }, tell: () => [...list.children].forEach((li) => li.tell()) };
}
