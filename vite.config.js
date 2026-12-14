import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vite';

function cleanHtmlUrlsPlugin() {
  const rewriteMiddleware = (roots) => (req, _res, next) => {
    if (!req.url) return next();
    const [rawPath, qs] = req.url.split('?');
    const clean = rawPath.replace(/\/+$/, '');
    if (clean && clean !== '/' && !clean.includes('.')) {
      for (const root of roots) {
        const candidate = join(root, `${clean}.html`);
        if (fs.existsSync(candidate)) {
          req.url = `${clean}.html${qs ? `?${qs}` : ''}`;
          break;
        }
      }
    }
    next();
  };

  return {
    name: 'novum-clean-html-urls',
    configureServer(server) {
      server.middlewares.use(rewriteMiddleware([__dirname, join(__dirname, 'public')]));
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewriteMiddleware([join(__dirname, 'dist')]));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [cleanHtmlUrlsPlugin()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        models: resolve(__dirname, 'models.html'),
        methodology: resolve(__dirname, 'methodology.html'),
      },
    },
  },
});
