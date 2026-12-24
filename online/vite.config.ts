import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const DEVELOPMENT_PORT = 4749

export default defineConfig({
  plugins: [react(), cloudflare()],
  publicDir: '../public',
  cacheDir: '../node_modules/.vite-online',
  server: { port: DEVELOPMENT_PORT, strictPort: true },
})
