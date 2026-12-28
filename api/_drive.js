// Reads the three public folders of the site from Google Drive: commercial work, behind the scenes, and the show.
// Personal Information and CV live next to them in the same Drive and are never listed here.
// With GOOGLE_API_KEY set it uses the official Drive API, without it it reads the folder's public embed page.
const ROOT = process.env.DRIVE_FOLDER_ID || '1STxXLMYPxiT5Y90NrHgPesjidr4HaOLY';
const VIDEO = /\.(mp4|mov|m4v|webm)$/i, IMAGE = /\.(jpe?g|png|webp|heic)$/i;
const PORTFOLIO = /portfolio/i, WORK = /compan|work|commercial/i, SCENES = /behind|bts|كواليس/i, SHOW = /سباعيات|seba/i;

const decode = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

async function viaApi(folder, key) {
  const q = encodeURIComponent(`'${folder}' in parents and trashed=false`);
  const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType)&orderBy=createdTime desc&pageSize=1000&key=${key}`);
  if (!r.ok) throw new Error(`Drive API ${r.status}`);
  return (await r.json()).files.map((f) => ({
    id: f.id, name: f.name, isFolder: f.mimeType === 'application/vnd.google-apps.folder',
    type: f.mimeType.startsWith('video/') ? 'video' : f.mimeType.startsWith('image/') ? 'image' : '',
  }));
}

export function parseEmbed(html) {
  return html.split('<div class="flip-entry" id="entry-').slice(1).map((chunk) => {
    const id = chunk.slice(0, chunk.indexOf('"'));
    const name = decode(chunk.match(/class="flip-entry-title">([^<]*)</)?.[1] ?? '');
    const isFolder = (chunk.match(/<a href="([^"]+)"/)?.[1] ?? '').includes('/folders/');
    const type = isFolder ? '' : VIDEO.test(name) || /\/type\/video\//.test(chunk) ? 'video' : IMAGE.test(name) ? 'image' : '';
    return { id, name, isFolder, type };
  });
}

async function viaEmbed(folder) {
  const r = await fetch(`https://drive.google.com/embeddedfolderview?id=${folder}`);
  if (!r.ok) throw new Error(`Drive ${r.status}`);
  const html = await r.text();
  if (!html.includes('flip-')) throw new Error('Drive sent an unexpected page');
  return parseEmbed(html);
}

// The folder called سباعيات first held behind-the-scenes clips. Until a Behind The Scenes folder exists,
// that is still what it holds, so its clips are never taken for the show's own material.
export function sortFolders(folders) {
  const named = (re) => folders.find((f) => re.test(f.name));
  const scenes = named(SCENES), show = named(SHOW);
  return { work: named(WORK), scenes: scenes ?? show, show: scenes ? show : undefined };
}

let cache = { at: 0, data: null };
export async function listMedia() {
  if (cache.data && Date.now() - cache.at < 60 * 1000) return cache.data;
  const key = process.env.GOOGLE_API_KEY;
  const read = (folder) => (key ? viaApi(folder, key) : viaEmbed(folder));
  const top = await read(ROOT);
  const portfolio = top.find((f) => f.isFolder && PORTFOLIO.test(f.name));
  const parts = sortFolders((portfolio ? await read(portfolio.id) : top).filter((f) => f.isFolder));
  // one level of subfolders is read too: a subfolder inside Companies & Work is taken as the client's name
  const collect = async (dir) => {
    if (!dir) return [];
    const items = await read(dir.id);
    const own = items.filter((f) => f.type).map(({ id, name, type }) => ({ id, name, type, folder: '' }));
    const subs = await Promise.all(items.filter((f) => f.isFolder).slice(0, 20).map(async (d) =>
      (await read(d.id)).filter((f) => f.type).map(({ id, name, type }) => ({ id, name, type, folder: d.name }))));
    return [...own, ...subs.flat()];
  };
  const [work, scenes, show] = await Promise.all([collect(parts.work), collect(parts.scenes), collect(parts.show)]);
  cache = { at: Date.now(), data: { work: work.filter((f) => f.type === 'video'), scenes, show } };
  return cache.data;
}

export async function isPublic(id) {
  if (!/^[\w-]{10,80}$/.test(id)) return null;
  const { work, scenes, show } = await listMedia();
  return [...work, ...scenes, ...show].find((f) => f.id === id) ?? null;
}
