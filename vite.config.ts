import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const GAME_PORT = 4747
const DEVELOPMENT_PORT = 4748

export default defineConfig({
  plugins: [react()],
  server: { port: DEVELOPMENT_PORT, strictPort: true },
  preview: { port: GAME_PORT, strictPort: true },
  test: {
    projects: [
      { extends: true, test: { name: 'rules', include: ['{src,online}/**/*.test.ts'], exclude: ['online/worker/server/**'] } },
      { extends: true, test: { name: 'server', include: ['online/worker/server/**/*.test.ts'], globalSetup: 'online/worker/server/buildOnline.ts' } },
    ],
  },
})
