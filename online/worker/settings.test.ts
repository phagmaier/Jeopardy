import { expect, test } from 'vitest'
import { ANSWER_COUNTDOWN_SECONDS } from '../../src/game/game.ts'
import config from '../cloudflare.config.ts'

test('the online game counts down to an answer for as long as the local game', () => {
  expect(config).toHaveProperty('worker.env.ANSWER_COUNTDOWN_SECONDS.value', String(ANSWER_COUNTDOWN_SECONDS))
})
