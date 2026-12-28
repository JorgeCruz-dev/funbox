import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const root = import.meta.dirname;

// Replaces `<!-- include: name -->` with partials/name.html, so the pages share
// their markup and still ship as plain static HTML.
function htmlPartials(): Plugin {
  const dir = join(root, 'partials');
  return {
    name: 'html-partials',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replace(/<!-- include: ([\w-]+) -->/g, (_, name) => readFileSync(join(dir, `${name}.html`), 'utf8')),
    },
    configureServer(server) {
      server.watcher.add(dir);
      server.watcher.on('change', (file) => {
        if (file.startsWith(dir)) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

export default defineConfig({
  base: './', // Base path for deployment (relative to support subdirectories and Live Server)
  plugins: [htmlPartials()],
  build: {
    rollupOptions: {
      input: ['index', 'n64', 'snes', 'gba', 'neogeo'].map((page) => resolve(root, `${page}.html`)),
    },
  },
  server: {
    // Required headers to enable SharedArrayBuffer in the browser for high performance cores
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  preview: {
    // Required headers to enable SharedArrayBuffer during local previews
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
});
