import { bindings, defineConfig, exports } from 'cf/config'
import { ANSWER_COUNTDOWN_SECONDS } from '../src/game/game.ts'

const DAY_IN_SECONDS = 24 * 60 * 60

export default defineConfig({
  worker: {
    name: 'trivia-night',
    entrypoint: './worker/index.ts',
    compatibilityDate: '2026-12-17',
    assets: { notFoundHandling: 'single-page-application', runWorkerFirst: ['/api/*'] },
    env: {
      HOST_PASSWORD: bindings.secret(),
      PASSWORD_GUESSES: bindings.rateLimit({ namespace: '4749', simple: { limit: 10, period: 60 } }),
      ANSWER_COUNTDOWN_SECONDS: bindings.text(String(ANSWER_COUNTDOWN_SECONDS)),
      SILENCE_LIMIT_SECONDS: bindings.text('12'),
      UNUSED_ROOM_SECONDS: bindings.text(String(DAY_IN_SECONDS)),
    },
    exports: { Room: exports.durableObject({ storage: 'sqlite' }) },
  },
})
