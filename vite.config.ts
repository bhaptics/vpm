import { defineConfig } from 'vite'
import source from './source.json' with { type: 'json' }

export default defineConfig({
  server: {
    proxy: {
      '/index.json': { target: new URL(source.url).origin, changeOrigin: true },
    },
  },
  preview: { proxy: {} },
})
