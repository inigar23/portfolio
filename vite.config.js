import { defineConfig } from 'vite'

// Relative base so the build runs from any folder or static host. three.js splits into its own chunks.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900, rolldownOptions: { output: { manualChunks(id) {
    if (id.includes('three.core')) return 'math'
    if (id.includes('three.module')) return 'webgl'
    if (id.includes('three/examples')) return 'loader'
  } } } },
  server: { port: 5813, strictPort: true },
  preview: { port: 5813, strictPort: true },
})
