import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

// El panel se sirve en /admin-ui/ (el prefijo /admin ya lo usa la API).
// Las peticiones a la API se resuelven en tiempo de ejecución:
//   - dev  -> http://localhost:8000  (VITE_API_BASE lo puede sobreescribir)
//   - prod -> mismo origen (el panel se monta junto a la API)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/admin-ui/',
  build: {
    outDir: path.resolve(rootDir, '../server/static/admin-ui'),
    emptyOutDir: true,
  },
  server: {
    port: 5175,
    host: true,
    allowedHosts: ['host.docker.internal', 'localhost', '127.0.0.1'],
    // La app sirve en /admin-ui/; la API responde en la raíz.
    // Se proxya "/admin/" (con barra) para no capturar "/admin-ui/…".
    proxy: {
      '/admin/': 'http://localhost:8000',
      '/auth': 'http://localhost:8000',
      '/user': 'http://localhost:8000',
      '/health': 'http://localhost:8000',
      '/openapi.json': 'http://localhost:8000',
    },
  },
  preview: {
    port: 4175,
    host: true,
    allowedHosts: ['host.docker.internal', 'localhost', '127.0.0.1'],
  },
});
