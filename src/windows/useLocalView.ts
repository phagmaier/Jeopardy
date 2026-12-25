import { localView } from '../bank/bank.ts'
import { type Game, stateOf } from '../game/game.ts'
import type { Audience, GameView } from '../game/view.ts'
import { useSecondsLeft } from '../useSecondsLeft.ts'

export function useLocalView(game: Game, audience: Audience): GameView {
  useSecondsLeft(stateOf(game).answerAt ?? 0)
  return localView(game, audience, Date.now())
}
