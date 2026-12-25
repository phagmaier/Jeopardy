import { gameNumbers } from '../bank/bank.ts'
import {
  CATEGORY_COUNT, type CluePosition, DEFAULT_OPTIONS, type Game, type GameOptions, ROW_COUNT, type Step, includesClue, stateOf, takeStep,
} from '../game/game.ts'

export const MAYA = 0
export const ROB = 1
export const SAMPLE_GAME = gameNumbers[0]!

export type Bet = { amount: number; isRight: boolean }
type Script = { marks: (clue: CluePosition) => Step[]; dailyDouble: Bet; final: Record<number, Bet> }

export const newGame = (players = ['Maya', 'Rob'], options: Partial<GameOptions> = {}): Game => ({
  ...DEFAULT_OPTIONS,
  length: 'short',
  ...options,
  version: 1,
  gameNumber: SAMPLE_GAME,
  players,
  starter: MAYA,
  dailyDoubles: [[{ category: 5, row: 4 }], [{ category: 1, row: 2 }, { category: 4, row: 4 }]],
  steps: [],
})

function play(game: Game, steps: Step[]): Game {
  return steps.reduce((before, step) => {
    const after = takeStep(before, step)
    if (after === before) throw new Error(`The rules don't allow ${JSON.stringify(step)} here`)
    return after
  }, game)
}

const mark = (player: number, { amount, isRight }: Bet): Step[] => [{ type: 'bet', amount }, { type: isRight ? 'right' : 'wrong', player }]

export function playToTheEnd(game: Game, { marks, dailyDouble, final }: Script): Game {
  const clues = Array.from({ length: CATEGORY_COUNT }, (_, category) => Array.from({ length: ROW_COUNT }, (_, row) => ({ category, row }))).flat()
  const played = clues.reduce((before, clue) => {
    const opened = play(before, [{ type: 'open', ...clue }])
    const answers = includesClue(game.dailyDoubles[0], clue) ? mark(stateOf(opened).picker, dailyDouble) : marks(clue)
    return play(opened, [...answers, { type: 'close' }])
  }, game)
  const ending = stateOf(played).final
  if (ending?.phase !== 'category') return played
  return play(played, [
    { type: 'final', startedAt: 0, isHostPlaying: false },
    { type: 'show' },
    ...ending.order.flatMap(player => mark(player, final[player] ?? { amount: 0, isRight: false })),
  ])
}
