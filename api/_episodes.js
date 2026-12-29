// Fares keeps the list of Sebaeyat episodes himself, in a file next to the show's folder in Drive.
// It can be a Google Sheet, an Excel or CSV file, or a Google Doc with one link per line.
// Only the Instagram link is required. Whatever is left empty is worked out here or simply not shown.
import { inflateRawSync } from 'node:zlib';

export const EPISODE_FILE = /episodes?|الحلقات|حلقات/i;
const MIME = { sheet: /google-apps\.spreadsheet/, doc: /google-apps\.document/, xlsx: /openxmlformats-officedocument\.spreadsheet|ms-excel/, csv: /text\/csv|comma-separated/ };
export const kindOf = (f) => Object.keys(MIME).find((k) => MIME[k].test(f.mime ?? '')) ?? (/\.xlsx$/i.test(f.name) ? 'xlsx' : /\.csv$/i.test(f.name) ? 'csv' : '');

/* ---------- reading the file ---------- */
export function parseCsv(text) {
  const rows = [[]]; let cell = '', quoted = false;
  const s = text.replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',' || c === ';' && !s.includes(',')) { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1).push(cell);
  return rows;
}

const text = (xml) => xml.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&amp;/g, '&');
export function parseXlsx(buf) {
  // an .xlsx is a zip: walk its directory, then read the first sheet
  let end = buf.length - 22; while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not an Excel file');
  const files = {}; let at = buf.readUInt32LE(end + 16);
  for (let n = buf.readUInt16LE(end + 10); n--;) {
    const method = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20), a = buf.readUInt16LE(at + 28), b = buf.readUInt16LE(at + 30), c = buf.readUInt16LE(at + 32), start = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + a), from = start + 30 + buf.readUInt16LE(start + 26) + buf.readUInt16LE(start + 28);
    files[name] = () => { const raw = buf.subarray(from, from + size); return (method ? inflateRawSync(raw, { maxOutputLength: 20e6 }) : raw).toString('utf8'); };
    at += 46 + a + b + c;
  }
  const shared = files['xl/sharedStrings.xml'] ? [...files['xl/sharedStrings.xml']().matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => text(m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, ''))) : [];
  const first = Object.keys(files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).sort((x, y) => x.length - y.length || (x < y ? -1 : 1))[0];
  const col = (ref) => [...ref.match(/[A-Z]+/)[0]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  return [...files[first]().matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map(([, row]) => {
    const out = [];
    for (const [, attrs, body = ''] of row.matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? '';
      out[col(attrs.match(/r="([A-Z]+\d+)"/)[1])] = /t="s"/.test(attrs) ? shared[v] ?? '' : /t="inlineStr"/.test(attrs) ? text(body) : text(v);
    }
    return Array.from(out, (x) => x ?? '');
  });
}
// a document: every Instagram link is an episode, and the words on its line (or the line above) are the title
export function parseDoc(s) {
  const lines = s.replace(/^\ufeff/, '').split(/\r?\n/).map((l) => l.trim());
  return lines.flatMap((l, i) => {
    const link = l.match(INSTAGRAM)?.[0]; if (!link) return [];
    const own = l.replace(/https?:\S+/g, '').replace(/^\s*(?:\d+[.)-]\s+|[-*•]\s*)|[\s:|-]+$/g, '').trim(), above = lines.slice(0, i).reverse().find(Boolean) ?? '';
    return [[link, own || (INSTAGRAM.test(above) ? '' : above)]];
  });
}

/* ---------- making sense of it ---------- */
const INSTAGRAM = /https?:\/\/(?:www\.|m\.)?instagram\.com\/\S+/i;
const FIELDS = {
  url: /link|url|instagram|رابط|لينك|انستجرام|إنستجرام/i, title: /title|name|عنوان|اسم/i, cover: /cover|thumb|image|photo|صورة|غلاف/i,
  date: /date|release|تاريخ/i, minutes: /minute|duration|length|مدة|دقيق/i, featured: /feature|pin|مميز|بارز/i,
};
const digits = (s) => String(s ?? '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();
const iso = (y, m, d) => (m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : '');

// Instagram numbers its posts by time, so the link itself says when the episode went up
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function whenPosted(code = '') {
  if (!/^[\w-]{10,12}$/.test(code)) return 0;
  let n = 0n; for (const c of code) n = n * 64n + BigInt(ABC.indexOf(c));
  const t = Number(n >> 23n) + 1314220021721;
  return t > Date.UTC(2011, 0) && t < Date.now() + 864e5 ? t : 0;
}
const cairo = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(t);

export function readDate(value, posted = 0) {
  const s = digits(value); let m;
  if (!s) return '';
  if (/^\d{5}(\.\d+)?$/.test(s)) return new Date(Date.UTC(1899, 11, 30) + Math.floor(s) * 864e5).toISOString().slice(0, 10);
  if ((m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return iso(+m[1], +m[2], +m[3]);
  if ((m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) {
    // 5/12 can be read two ways: the one closer to the day in the link is the right one
    const both = [iso(+m[3], +m[2], +m[1]), iso(+m[3], +m[1], +m[2])].filter(Boolean);
    return both.sort((a, b) => (posted ? Math.abs(Date.parse(a) - posted) - Math.abs(Date.parse(b) - posted) : 0))[0] ?? '';
  }
  const t = Date.parse(`${s} UTC`);
  return Number.isNaN(t) ? '' : new Date(t).toISOString().slice(0, 10);
}
export const plain = (s) => digits(s).normalize('NFKC').toLowerCase().replace(/\.[a-z0-9]{2,5}$/, '').replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}]+/gu, '');
const yes = (s) => /^(yes|y|true|1|x|نعم|اه|أه|ايوه|أيوه|✓|✔|✅|★|⭐)/i.test(digits(s));

// images: the pictures in the show's folder. One that carries the episode's name becomes its cover by itself.
export function toEpisodes(rows, images = []) {
  const head = rows.findIndex((r) => r.some((c) => FIELDS.url.test(c) && !INSTAGRAM.test(c)) && r.filter(Boolean).length > 1);
  const map = {};
  if (head >= 0) rows[head].forEach((c, i) => { const k = Object.keys(FIELDS).find((f) => !(f in map) && FIELDS[f].test(c)); if (k) map[k] = i; });
  const seen = new Set();
  return rows.slice(head + 1).flatMap((r) => {
    const link = (r[map.url] ?? '').match(INSTAGRAM)?.[0] ?? r.map((c) => String(c).match(INSTAGRAM)?.[0]).find(Boolean);
    if (!link) return [];
    const code = link.match(/\/(?:reels?|p|tv)\/([\w-]+)/)?.[1] ?? '', url = code ? `https://www.instagram.com/reel/${code}/` : link.split(/[?#]/)[0];
    if (seen.has(url)) return []; seen.add(url);
    const posted = whenPosted(code), get = (k) => String(r[map[k]] ?? '').trim();
    const title = (map.title != null ? get('title') : r.find((c) => c && !INSTAGRAM.test(c) && !/^[\d\s./:-]+$/.test(digits(c))) ?? '').slice(0, 120);
    const cover = get('cover'), asked = cover.match(/[-\w]{25,}/)?.[0], key = plain(cover), name = plain(title);
    const picture = asked ? { id: asked } : (key && images.find((f) => plain(f.name) === key)) || (name && images.filter((f) => { const n = plain(f.name); return n.length > 1 && name.startsWith(n); }).sort((a, b) => b.name.length - a.name.length)[0]);
    const minutes = digits(get('minutes')).match(/\d+(?:[.:]\d+)?/)?.[0] ?? '';
    return [{ code, url, title, date: readDate(get('date'), posted) || (posted ? cairo(posted) : ''), minutes: Math.round(parseFloat(minutes.replace(':', '.'))) || 0, cover: picture?.id ?? '', featured: yes(get('featured')), posted }];
  }).sort((a, b) => (b.date || '9999').localeCompare(a.date || '9999') || b.posted - a.posted).slice(0, 60).map(({ posted, ...e }) => e);
}

export async function readEpisodes(file, images) {
  const kind = kindOf(file), get = async (url) => { const r = await fetch(url); if (!r.ok || /text\/html/.test(r.headers.get('content-type') ?? '')) throw new Error(`episodes ${r.status}`); return r; };
  const raw = `https://drive.usercontent.google.com/download?id=${file.id}&export=download&confirm=t`;
  const rows = kind === 'sheet' ? parseCsv(await (await get(`https://docs.google.com/spreadsheets/d/${file.id}/export?format=csv`)).text())
    : kind === 'doc' ? parseDoc(await (await get(`https://docs.google.com/document/d/${file.id}/export?format=txt`)).text())
      : kind === 'xlsx' ? parseXlsx(Buffer.from(await (await get(raw)).arrayBuffer()))
        : parseCsv(await (await get(raw)).text());
  return toEpisodes(rows, images);
}
