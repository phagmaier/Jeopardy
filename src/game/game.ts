export const CATEGORY_COUNT = 6
export const CLUE_VALUES = [200, 400, 600, 800, 1000]
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6

export type CluePosition = { category: number; row: number }

export type Step =
  | ({ type: 'open' } & CluePosition)
  | { type: 'right'; player: number }
  | { type: 'wrong'; player: number }
  | { type: 'nobody' }
  | { type: 'close' }
  | { type: 'correct'; player: number; score: number }

export type Game = {
  version: 1
  players: string[]
  starter: number
  steps: Step[]
}

export type OpenClue = CluePosition & {
  missed: number[]
  winner: number | null
  answerShown: boolean
}

export type GameState = {
  scores: number[]
  picker: number
  played: CluePosition[]
  open: OpenClue | null
}

export const clueValue = (row: number) => CLUE_VALUES[row] ?? 0

export const isPlayed = (state: GameState, { category, row }: CluePosition) =>
  state.played.some(clue => clue.category === category && clue.row === row)

export const isBoardFinished = (state: GameState) =>
  state.played.length === CATEGORY_COUNT * CLUE_VALUES.length

export const canAnswer = ({ open }: GameState, player: number) =>
  open !== null && !open.answerShown && !open.missed.includes(player)

const isIndexBelow = (index: number, limit: number) =>
  Number.isInteger(index) && index >= 0 && index < limit

function isAllowed(state: GameState, step: Step): boolean {
  const isPlayer = (player: number) => isIndexBelow(player, state.scores.length)
  switch (step.type) {
    case 'open':
      return (
        state.open === null &&
        isIndexBelow(step.category, CATEGORY_COUNT) &&
        isIndexBelow(step.row, CLUE_VALUES.length) &&
        !isPlayed(state, step)
      )
    case 'right':
    case 'wrong':
      return isPlayer(step.player) && canAnswer(state, step.player)
    case 'nobody':
      return state.open !== null && !state.open.answerShown
    case 'close':
      return state.open !== null && state.open.answerShown
    case 'correct':
      return (
        state.open === null &&
        isPlayer(step.player) &&
        Number.isSafeInteger(step.score) &&
        state.scores[step.player] !== step.score
      )
    default:
      return false
  }
}

const withScore = (scores: number[], player: number, change: (score: number) => number) =>
  scores.map((score, index) => (index === player ? change(score) : score))

function apply(state: GameState, step: Step): GameState {
  const { open } = state
  if (step.type === 'open') {
    const { category, row } = step
    return { ...state, open: { category, row, missed: [], winner: null, answerShown: false } }
  }
  if (step.type === 'correct') {
    return { ...state, scores: withScore(state.scores, step.player, () => step.score) }
  }
  if (open === null) return state
  const value = clueValue(open.row)
  switch (step.type) {
    case 'right':
      return {
        ...state,
        scores: withScore(state.scores, step.player, score => score + value),
        open: { ...open, winner: step.player, answerShown: true },
      }
    case 'wrong': {
      const missed = [...open.missed, step.player]
      return {
        ...state,
        scores: withScore(state.scores, step.player, score => score - value),
        open: { ...open, missed, answerShown: missed.length === state.scores.length },
      }
    }
    case 'nobody':
      return { ...state, open: { ...open, answerShown: true } }
    case 'close':
      return {
        ...state,
        picker: open.winner ?? state.picker,
        played: [...state.played, { category: open.category, row: open.row }],
        open: null,
      }
  }
}

export function stateOf(game: Game): GameState {
  const start: GameState = {
    scores: game.players.map(() => 0),
    picker: game.starter,
    played: [],
    open: null,
  }
  return game.steps.reduce((state, step) => {
    if (!isAllowed(state, step)) throw new Error(`The rules don't allow ${JSON.stringify(step)} here`)
    return apply(state, step)
  }, start)
}

export const takeStep = (game: Game, step: Step): Game =>
  isAllowed(stateOf(game), step) ? { ...game, steps: [...game.steps, step] } : game

export const undoStep = (game: Game): Game => ({ ...game, steps: game.steps.slice(0, -1) })
