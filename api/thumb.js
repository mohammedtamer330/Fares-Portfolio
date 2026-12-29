import { isPublic } from './_drive.js';

// The Drive thumbnail of a file in the public folders, and nothing else.
export default async function handler(req, res) {
  const { searchParams: q } = new URL(req.url, 'http://x'), id = q.get('id') ?? '', width = q.get('w') === '1600' ? 1600 : 1000;
  const fail = (code) => { res.statusCode = code; res.setHeader('Cache-Control', 'no-store'); res.end(); };
  try {
    if (!(await isPublic(id))) return fail(404);
    const r = await fetch(`https://drive.google.com/thumbnail?id=${id}&sz=w${width}`);
    const type = r.headers.get('content-type') ?? '';
    if (!r.ok || !type.startsWith('image/')) return fail(404);
    res.statusCode = 200;
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, s-maxage=86400, max-age=3600');
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch { fail(502); }
}
