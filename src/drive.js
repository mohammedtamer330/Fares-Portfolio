// Turns the Drive listing into what the page shows. Drive decides what exists, works.js only adds detail.
const EXT = /\.(mp4|mov|m4v|webm|jpe?g|png|webp|heic|dng)$/i;
const PICTURES = /[\p{Extended_Pictographic}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}♂♀]+/gu;
const clean = (name) => name.normalize('NFKC').replace(EXT, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();

// Names a camera, a phone or an app gave the file: IMG_2997, Photo_1049824_DJI_2026…, dji_mimo_…, 3F56BF2F-E9E5-…, WhatsApp Video 2026-…
const MACHINE = /^(img|dsc|mvi|vid|pxl|gopr|gh\d|dji|dji mimo|photo|video|screen ?(shot|recording)|whatsapp|snapchat|capcut|inshot|export|final|untitled|copy of|original|mimo)\b/i;
export function isMachineName(text) {
  const words = text.replace(MACHINE, '').replace(/\b(dji|mimo|img|photo|video|original|jpe?g|mp4|mov|final|copy|at|am|pm|image|d)\b/gi, '').replace(/[\d\s().:_-]+/g, ' ').trim();
  if (/^[0-9a-f]{6,}([\s-][0-9a-f]{3,}){2,}/i.test(text)) return true;
  if (!/\p{L}{3}/u.test(text)) return !letters(text);
  return (MACHINE.test(text) || /^\d{6,}/.test(text)) && !/\p{L}{3}/u.test(words);
}
const letters = (t) => /\p{L}{2}/u.test(t) && !/\d{3}/.test(t);

// A caption pasted as a file name becomes its first sentence, without the emojis and the hashtags
function headline(text) {
  const parts = text.replace(/#\S+/g, ' ').split(PICTURES).flatMap((p) => p.split(/[.!?؟…\n|]+/)).map((p) => p.replace(/^[\s,،:;-]+|[\s,،:;-]+$/g, '').replace(/\s+/g, ' ')).filter((p) => p.length > 2);
  let t = parts.find((p) => p.length > 9) ?? parts[0] ?? '';
  if (t.length > 58) t = `${t.slice(0, 56).replace(/\s+\S*$/, '')}…`;
  return t;
}
// "Client - Title.mp4", or a subfolder named after the client, or just the caption as the title
export function readName(name, folder = '') {
  const text = clean(name), cut = text.match(/^(.{2,40}?)\s+[-–—|]\s+(.+)$/), title = cut ? cut[2] : text;
  return { client: folder || (cut ? headline(cut[1]) || cut[1] : ''), title: isMachineName(title) ? '' : headline(title) };
}
export const slug = (v) => { const s = `${v.client ?? ''} ${v.title ?? ''}`.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); return s.length > 5 ? s : v.id; };

const same = (a, b) => clean(a) === clean(b);
const base = (dir, item) => ({ ...item, src: `/media/${dir}/${item.id}.mp4`, loop: `/media/${dir}/${item.id}-loop.mp4`, poster: `/media/${dir}/${item.id}.webp`, ready: true, folder: item.folder ?? '' });
const fresh = (f) => ({
  id: f.id, type: f.type, ...readName(f.name, f.folder), folder: f.folder, dur: 0, ratio: 0, fresh: true,
  src: f.type === 'image' ? `/api/thumb?id=${f.id}&w=1600` : `/api/video?id=${f.id}`, loop: f.type === 'image' ? '' : `/api/video?id=${f.id}`, poster: `/api/thumb?id=${f.id}`,
});

export function merge(dir, known, files) {
  const ready = known.map((k) => base(dir, k));
  if (!files) return ready;
  const live = new Map(files.map((f) => [f.id, f]));
  const kept = ready.filter((k) => live.has(k.id)).map((k) => {
    const f = live.get(k.id);
    if (same(f.name, k.name)) return f.folder ? { ...k, folder: f.folder, client: dir === 'work' ? f.folder : k.client } : k;
    // renamed: Drive's wording wins, unless the new name is only a camera's
    const read = readName(f.name, dir === 'work' ? f.folder : '');
    return { ...k, folder: f.folder, client: read.client || k.client, title: read.title || k.title };
  });
  const have = new Set(known.map((k) => k.id));
  return [...files.filter((f) => !have.has(f.id)).map(fresh), ...kept];
}

// the list of episodes: Fares's own file when there is one, with whatever it leaves out filled in from here
export function mergeEpisodes(known, live) {
  const cover = (code) => `/media/covers/${code}.webp`, at = new Map(known.map((k) => [k.code, k]));
  const own = (k) => ({ ...k, url: `https://www.instagram.com/reel/${k.code}/`, cover: cover(k.cover ?? k.code) });
  if (!live?.length) return known.map(own);
  return live.map((e) => {
    const k = at.get(e.code), prepared = known.find((x) => x.photo && x.photo === e.cover);
    return {
      ...e, title: e.title || k?.title || 'حلقة جديدة', part: k && (!e.title || e.title === k.title) ? k.part : '', date: e.date || k?.date || '', minutes: e.minutes || k?.minutes || 0,
      cover: e.cover ? (prepared ? cover(prepared.cover ?? prepared.code) : `/api/thumb?id=${e.cover}`) : k ? own(k).cover : '',
    };
  });
}

export async function readDrive() {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
  try {
    const r = await fetch('/api/media', { signal: stop.signal });
    const data = r.ok ? await r.json() : null;
    return data?.ok ? data : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
