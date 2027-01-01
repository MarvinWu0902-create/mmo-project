import { defineConfig } from 'vite';

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  build: { target: 'es2022', outDir: 'dist', rollupOptions: { input: ['index.html', 'samples.html'].map((f) => `${import.meta.dirname}/${f}`) }, emptyOutDir: true, chunkSizeWarningLimit: 900 },
});
