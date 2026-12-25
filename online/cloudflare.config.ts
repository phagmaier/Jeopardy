import { bindings, defineConfig, exports } from 'cf/config'

const DAY_IN_SECONDS = 24 * 60 * 60

export default defineConfig({
  worker: {
    name: 'trivia-night',
    entrypoint: './worker/index.ts',
    compatibilityDate: '2026-12-17',
    assets: { notFoundHandling: 'single-page-application', runWorkerFirst: ['/api/*'] },
    env: {
      HOST_PASSWORD: bindings.secret(),
      ANSWER_COUNTDOWN_SECONDS: bindings.text('3'),
      SILENCE_LIMIT_SECONDS: bindings.text('12'),
      UNUSED_ROOM_SECONDS: bindings.text(String(DAY_IN_SECONDS)),
    },
    exports: {
      Room: exports.durableObject({ storage: 'sqlite' }),
      PasswordTries: exports.durableObject({ storage: 'sqlite' }),
    },
  },
})
