import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

// Lets `import.meta.glob('../content/*.md', { import: 'default' })`
// return the raw markdown as a string.
const markdownRawPlugin: Plugin = {
  name: 'vite-plugin-markdown-raw',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('.md')) {
      return {
        code: `export default ${JSON.stringify(code)};`,
        map: null,
      };
    }
    return null;
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), markdownRawPlugin],
  base: '/docs/',
  build: {
    outDir: path.resolve(rootDir, '../server/static/docs'),
    emptyOutDir: true,
  },
  server: {
    port: 5174,
    proxy: {
      '/openapi.json': 'http://localhost:8000',
    },
  },
  preview: {
    port: 4173,
    host: true,
    allowedHosts: ['host.docker.internal', 'localhost', '127.0.0.1'],
  },
});
