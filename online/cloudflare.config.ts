import { bindings, defineConfig, exports } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'trivia-night',
    entrypoint: './worker/index.ts',
    compatibilityDate: '2026-12-17',
    assets: { notFoundHandling: 'single-page-application', runWorkerFirst: ['/api/*'] },
    env: { HOST_PASSWORD: bindings.secret() },
    exports: { Room: exports.durableObject({ storage: 'sqlite' }) },
  },
})
