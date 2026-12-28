import { isPublic } from './_drive.js';

// Drive does not let other sites play its files in a <video>. This passes them through in small pieces,
// for new uploads that have no optimised copy yet. Only files in the public folders are served.
const PIECE = 3 * 1024 * 1024;
export default async function handler(req, res) {
  const id = new URL(req.url, 'http://x').searchParams.get('id') ?? '';
  const fail = (code) => { res.statusCode = code; res.setHeader('Cache-Control', 'no-store'); res.end(); };
  try {
    const file = await isPublic(id);
    if (!file || file.type !== 'video') return fail(404);
    const [, from = '0', to = ''] = (req.headers.range ?? '').match(/bytes=(\d+)-(\d*)/) ?? [];
    const start = Number(from), end = Math.min(to ? Number(to) : Infinity, start + PIECE - 1);
    const r = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { headers: { Range: `bytes=${start}-${end}` } });
    const type = r.headers.get('content-type') ?? '';
    if (r.status !== 206 || type.startsWith('text/')) return fail(r.status === 416 ? 416 : 502);
    res.statusCode = 206;
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Range', r.headers.get('content-range'));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch { fail(502); }
}
