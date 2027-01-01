import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    chunkSizeWarningLimit: 3000,
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
});
