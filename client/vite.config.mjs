import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import backend from '../server/config.js';

const proxy = { '/api': `http://${backend.host}:${backend.port}` };

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  build: { outDir: '../dist', emptyOutDir: true },
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
  preview: { host: '127.0.0.1', proxy },
});
