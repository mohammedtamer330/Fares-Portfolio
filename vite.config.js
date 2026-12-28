import { pathToFileURL } from 'node:url';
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

export default { plugins: [api(), share], build: { target: 'es2020', cssTarget: 'chrome107' } };
