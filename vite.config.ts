import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  // Keep the immutable campus survey and engine cacheable when scene code changes.
  build: {
    assetsDir: 'compiled',
    chunkSizeWarningLimit: 1050,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/study/data/compact.json')) return 'terrain'
          if (id.includes('/study/data/grade.json')) return 'elevation'
          if (id.includes('/src/skyline.json')) return 'skyline'
          if (id.includes('/src/outerGrade.json') || id.includes('/src/outerPaving.json')) return 'surroundings'
          if (id.includes('/study/data/')) return 'features'
          if (id.includes('/node_modules/three/')) return 'engine'
        },
      },
    },
  },
  json: { stringify: true },
})
