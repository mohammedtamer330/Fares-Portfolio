// Turns the Drive listing into what the page shows. Drive decides what exists, works.js only adds detail.
const EXT = /\.(mp4|mov|m4v|webm|jpe?g|png|webp|heic)$/i;
const CAMERA = /^(img|dji|video|mvi|vid|dsc|pxl|\d)[\w-]*\d{3}/i;
const clean = (name) => name.replace(EXT, '').replace(/^[_\s]+/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();

// "Client - Title.mp4", or a subfolder named after the client, or just the caption as the title
export function readName(name, folder = '') {
  const text = clean(name), cut = text.match(/^(.{2,40}?)\s+[-–|]\s+(.+)$/);
  const title = cut ? cut[2] : text;
  return { client: folder || (cut ? cut[1] : ''), title: CAMERA.test(title) ? 'Untitled clip' : title.length > 70 ? `${title.slice(0, 68).trim()}…` : title };
}

const base = (dir, item) => ({ ...item, src: `/media/${dir}/${item.id}.mp4`, loop: `/media/${dir}/${item.id}-loop.mp4`, poster: `/media/${dir}/${item.id}.webp`, ready: true });
const fresh = (f) => ({
  id: f.id, type: f.type, ...readName(f.name, f.folder), dur: 0, ratio: 0.5625, fresh: true,
  src: `/api/video?id=${f.id}`, loop: `/api/video?id=${f.id}`, poster: `/api/thumb?id=${f.id}`,
});

export function merge(dir, known, files) {
  const ready = known.map((k) => base(dir, k));
  if (!files) return ready;
  const live = new Map(files.map((f) => [f.id, f]));
  const kept = ready.filter((k) => live.has(k.id)).map((k) => {
    const f = live.get(k.id);
    if (f.name.normalize() === k.name.normalize() && !f.folder) return k;
    // moved into a client's folder or renamed: Drive's wording wins
    const read = f.name.normalize() === k.name.normalize() ? { client: f.folder } : readName(f.name, f.folder);
    return { ...k, ...read, client: read.client || k.client };
  });
  const have = new Set(known.map((k) => k.id));
  return [...files.filter((f) => !have.has(f.id)).map(fresh), ...kept];
}

export async function readDrive() {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
  try {
    const r = await fetch('/api/media', { signal: stop.signal });
    const data = r.ok ? await r.json() : null;
    return data?.ok ? data : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
