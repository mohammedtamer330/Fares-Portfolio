import { listMedia } from './_drive.js';

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const data = await listMedia();
    res.setHeader('Cache-Control', 'public, s-maxage=120');
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true, ...data }));
  } catch {
    res.statusCode = 502;
    res.setHeader('Cache-Control', 'no-store');
    res.end('{"ok":false}');
  }
}
