import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const pages = process.env.GITHUB_PAGES === 'true';
export default defineConfig({
  base: pages ? '/enso/' : '/',
  plugins: [{
    name: 'pages-dynamic-assets',
    enforce: 'pre',
    transform(code, id) {
      if (!pages || !id.includes('/src/') || !id.endsWith('.js')) return null;
      return code.replace(/(["'`])\/(img|video|fonts)\//g, '$1/enso/$2/');
    },
    transformIndexHtml(html) {
      return pages ? html.replace(/data-inline-svg="\/img\//g, 'data-inline-svg="/enso/img/') : html;
    },
  }],
  build: {
    target: 'es2022',
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        legacy: fileURLToPath(new URL('./legacy.html', import.meta.url)),
      },
    },
  },
  server: { port: 5173 },
});
