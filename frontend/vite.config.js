import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    target: ['es2015', 'chrome79', 'safari13'],
    cssTarget: ['chrome79', 'safari13']
  },
  server: {
    port: 3000
  }
})
