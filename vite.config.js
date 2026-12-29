import { pathToFileURL } from 'node:url';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Runs the /api functions during `npm run dev` and `npm run preview`, the way Vercel runs them online.
const api = () => {
  const use = (server) => {
    server.middlewares.use(async (req, res, next) => {
      const name = req.url.match(/^\/api\/(media|thumb|video)(\?|$)/)?.[1];
      if (!name) return next();
      try {
        const { default: handler } = await import(pathToFileURL(resolve(`api/${name}.js`)).href);
        await handler(req, res);
      } catch (error) { next(error); }
    });
  };
  return { name: 'local-api', configureServer: use, configurePreviewServer: use };
};

// WhatsApp and Instagram need the full address of the share picture. Vercel provides the domain while it builds.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const share = { name: 'share-picture', transformIndexHtml: (html) => (domain ? html.replace('content="/media/og.jpg"', `content="https://${domain}/media/og.jpg"`) : html) };

// Older in-app browsers do not know the small viewport units. The page asks for them through two variables that fall back to vh.
const units = { name: 'viewport-units', enforce: 'pre', transform: (code, id) => (id.endsWith('style.css') ? `:root{--svh:1vh;--dvh:1vh}@supports(height:1svh){:root{--svh:1svh;--dvh:1dvh}}\n${code.replace(/(-?[\d.]+)(svh|dvh)\b/g, (_, n, u) => `calc(var(--${u}) * ${n})`)}` : null) };

// Every project has a page of its own at /w/<client-title>, so a shared link shows that video and not the front page.
// Videos added in Drive later have no page here: they open through the rewrite in vercel.json.
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pages = { name: 'project-pages', apply: 'build', writeBundle: async ({ dir }) => {
  const [{ works }, { slug }] = await Promise.all(['src/works.js', 'src/drive.js'].map((f) => import(pathToFileURL(resolve(f)).href)));
  const page = readFileSync(resolve(dir, 'index.html'), 'utf8'), site = domain ? `https://${domain}` : '';
  for (const v of works) {
    const title = esc(`${v.title}, ${v.client}`), path = `/w/${slug(v)}`, image = existsSync(resolve(`public/media/share/${v.id}.jpg`)) ? `/media/share/${v.id}.jpg` : '/media/og.jpg';
    const html = page.replace(/<title>[^<]*/, `<title>${title}, by Fares Elsbaey`).replace(/(property="og:title" content=")[^"]*/, `$1${title}`)
      .replace(/((?:name|property)="(?:og:)?description" content=")[^"]*/g, `$1A video by Fares Elsbaey for ${esc(v.client)}.`).replace(/(property="og:image" content=")[^"]*/, `$1${site}${image}`)
      .replace('<meta property="og:type"', `<meta property="og:url" content="${site}${path}">\n<meta property="og:type"`);
    mkdirSync(resolve(dir, path.slice(1)), { recursive: true }); writeFileSync(resolve(dir, `${path.slice(1)}/index.html`), html);
  }
} };

export default { plugins: [api(), share, units, pages], build: { target: 'es2020', cssTarget: 'chrome107' } };
