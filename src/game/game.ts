export const CATEGORY_COUNT = 6
export const CLUE_VALUES = [200, 400, 600, 800, 1000]
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6

export type CluePosition = { category: number; row: number }

export type Step =
  | ({ type: 'open'; isHostPlaying?: boolean } & CluePosition)
  | { type: 'lock'; player: number }
  | { type: 'show' }
  | { type: 'right'; player: number }
  | { type: 'wrong'; player: number }
  | { type: 'nobody' }
  | { type: 'close' }
  | { type: 'correct'; player: number; score: number }

export type Game = {
  version: 1
  players: string[]
  starter: number
  isHostPlaying: boolean
  steps: Step[]
}

export type OpenClue = CluePosition & {
  isHostPlaying: boolean
  locked: number[]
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

export const canLockIn = (open: OpenClue, player: number) =>
  open.isHostPlaying && !open.answerShown && !open.locked.includes(player)

export const nextToMark = (open: OpenClue) =>
  open.answerShown && open.winner === null ? open.locked.find(player => !open.missed.includes(player)) : undefined

export const canMark = (open: OpenClue, player: number) =>
  open.isHostPlaying ? nextToMark(open) === player : !open.answerShown && !open.missed.includes(player)

export const canClose = (open: OpenClue) => open.answerShown && nextToMark(open) === undefined

const isIndexBelow = (index: number, limit: number) =>
  Number.isInteger(index) && index >= 0 && index < limit

function isAllowed(state: GameState, step: Step): boolean {
  const { open } = state
  const isPlayer = (player: number) => isIndexBelow(player, state.scores.length)
  switch (step.type) {
    case 'open':
      return (
        open === null &&
        isIndexBelow(step.category, CATEGORY_COUNT) &&
        isIndexBelow(step.row, CLUE_VALUES.length) &&
        !isPlayed(state, step)
      )
    case 'lock':
      return open !== null && isPlayer(step.player) && canLockIn(open, step.player)
    case 'show':
      return open !== null && open.isHostPlaying && !open.answerShown
    case 'right':
    case 'wrong':
      return open !== null && isPlayer(step.player) && canMark(open, step.player)
    case 'nobody':
      return open !== null && !open.isHostPlaying && !open.answerShown
    case 'close':
      return open !== null && canClose(open)
    case 'correct':
      return (
        open === null &&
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
    const { category, row, isHostPlaying = false } = step
    return {
      ...state,
      open: { category, row, isHostPlaying, locked: [], missed: [], winner: null, answerShown: false },
    }
  }
  if (step.type === 'correct') {
    return { ...state, scores: withScore(state.scores, step.player, () => step.score) }
  }
  if (open === null) return state
  const value = clueValue(open.row)
  switch (step.type) {
    case 'lock':
      return { ...state, open: { ...open, locked: [...open.locked, step.player] } }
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
        open: { ...open, missed, answerShown: open.answerShown || missed.length === state.scores.length },
      }
    }
    case 'show':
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

export const setHostPlaying = (game: Game, isHostPlaying: boolean): Game =>
  stateOf(game).open ? game : { ...game, isHostPlaying }
