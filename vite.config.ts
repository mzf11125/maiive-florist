import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Two real pages, so unknown paths give a 404 in preview too.
  appType: 'mpa',
  build: {
    rollupOptions: { input: ['index.html', 'id/index.html'] },
    target: 'es2022',
    modulePreload: { polyfill: false },
  },
})
