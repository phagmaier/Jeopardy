export const CATEGORY_COUNT = 6
export const ROW_COUNT = 5
export const DAILY_DOUBLE_COUNTS = [1, 2]
export const MIN_DAILY_DOUBLE_BET = 5
export const CLUE_COUNTDOWN_SECONDS = 10
export const FINAL_COUNTDOWN_SECONDS = 30
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6

export type CluePosition = { category: number; row: number }

type OpenStep = { type: 'open'; isHostPlaying?: boolean } & CluePosition

export type Step =
  | OpenStep
  | { type: 'lock'; player: number }
  | { type: 'show' }
  | { type: 'right'; player: number }
  | { type: 'wrong'; player: number }
  | { type: 'nobody' }
  | { type: 'close' }
  | { type: 'correct'; player: number; score: number }
  | { type: 'bet'; amount: number }
  | { type: 'advance' }
  | { type: 'open-final'; isHostPlaying: boolean }
  | { type: 'mark-final'; player: number; bet: number; isRight: boolean }

export type Countdown = { seconds: number; endsAt: number }

export type Game = {
  version: 1
  players: string[]
  starter: number
  isHostPlaying: boolean
  gameNumber: number
  dailyDoubles: CluePosition[][]
  countdown?: Countdown | undefined
  steps: Step[]
}

export type OpenClue = CluePosition & {
  isHostPlaying: boolean
  stake: number | null
  bettor: number | null
  locked: number[]
  missed: number[]
  winner: number | null
  answerShown: boolean
}

export type FinalMark = { player: number; bet: number; isRight: boolean }

export type FinalClueState = {
  participants: number[]
  isOpen: boolean
  isHostPlaying: boolean
  answerShown: boolean
  marks: FinalMark[]
}

export type GameState = {
  scores: number[]
  picker: number
  board: number
  played: CluePosition[]
  open: OpenClue | null
  final: FinalClueState | null
  isFinished: boolean
}

export const clueValue = (board: number, row: number) => 200 * (row + 1) * (board + 1)

export const boardValues = (board: number) => Array.from({ length: ROW_COUNT }, (_, row) => clueValue(board, row))

const includesPosition = (positions: CluePosition[], { category, row }: CluePosition) =>
  positions.some(position => position.category === category && position.row === row)

export const isPlayed = (state: GameState, position: CluePosition) => includesPosition(state.played, position)

export const isBoardFinished = (state: GameState) => state.played.length === CATEGORY_COUNT * ROW_COUNT

export const isLastBoard = (state: GameState) => state.board === DAILY_DOUBLE_COUNTS.length - 1

export const needsBet = (open: OpenClue) => open.stake === null

export const dailyDoubleBetLimits = (state: GameState, bettor: number) => ({
  min: MIN_DAILY_DOUBLE_BET,
  max: Math.max(state.scores[bettor] ?? 0, clueValue(state.board, ROW_COUNT - 1)),
})

export const canLockIn = (open: OpenClue, player: number) =>
  open.isHostPlaying && open.bettor === null && !open.answerShown && !open.locked.includes(player)

export const nextToMark = (open: OpenClue) =>
  open.answerShown && open.winner === null ? open.locked.find(player => !open.missed.includes(player)) : undefined

export const canMark = (open: OpenClue, player: number) => {
  if (needsBet(open) || (open.bettor !== null && open.bettor !== player)) return false
  return open.isHostPlaying ? nextToMark(open) === player : !open.answerShown && !open.missed.includes(player)
}

export const canClose = (open: OpenClue) => open.answerShown && nextToMark(open) === undefined

export const nextFinalMark = (final: FinalClueState) =>
  final.answerShown ? final.participants[final.marks.length] : undefined

export const canCorrectScores = (state: GameState) =>
  state.open === null && (state.final === null || state.isFinished)

export const isClueOpen = (state: GameState) => state.open !== null || (state.final !== null && state.final.isOpen)

export const canCountDown = ({ open, final }: GameState) =>
  open !== null ? !needsBet(open) && !open.answerShown : final !== null && final.isOpen && !final.answerShown

export const winnersOf = (state: GameState) => {
  const best = Math.max(...state.scores)
  return state.scores.flatMap((score, player) => (score === best ? [player] : []))
}

const isAmountWithin = (amount: number, min: number, max: number) =>
  Number.isSafeInteger(amount) && amount >= min && amount <= max

const isIndexBelow = (index: number, limit: number) =>
  Number.isInteger(index) && index >= 0 && index < limit

function isAllowed(state: GameState, step: Step): boolean {
  const { open, final } = state
  const isPlayer = (player: number) => isIndexBelow(player, state.scores.length)
  switch (step.type) {
    case 'open':
      return (
        open === null &&
        final === null &&
        !state.isFinished &&
        isIndexBelow(step.category, CATEGORY_COUNT) &&
        isIndexBelow(step.row, ROW_COUNT) &&
        !isPlayed(state, step)
      )
    case 'lock':
      return open !== null && isPlayer(step.player) && canLockIn(open, step.player)
    case 'show':
      if (final !== null) return final.isOpen && !final.answerShown
      return open !== null && open.isHostPlaying && !needsBet(open) && !open.answerShown
    case 'right':
    case 'wrong':
      return open !== null && isPlayer(step.player) && canMark(open, step.player)
    case 'nobody':
      return open !== null && open.bettor === null && !open.isHostPlaying && !open.answerShown
    case 'close':
      if (final !== null) return !state.isFinished && final.answerShown && nextFinalMark(final) === undefined
      return open !== null && canClose(open)
    case 'correct':
      return (
        canCorrectScores(state) &&
        isPlayer(step.player) &&
        Number.isSafeInteger(step.score) &&
        state.scores[step.player] !== step.score
      )
    case 'bet': {
      if (open === null || open.bettor === null || !needsBet(open)) return false
      const { min, max } = dailyDoubleBetLimits(state, open.bettor)
      return isAmountWithin(step.amount, min, max)
    }
    case 'advance':
      return open === null && final === null && !state.isFinished && isBoardFinished(state)
    case 'open-final':
      return final !== null && !final.isOpen
    case 'mark-final':
      return (
        final !== null &&
        !state.isFinished &&
        nextFinalMark(final) === step.player &&
        typeof step.isRight === 'boolean' &&
        isAmountWithin(step.bet, 0, state.scores[step.player] ?? 0)
      )
    default:
      return false
  }
}

const withScore = (scores: number[], player: number, change: (score: number) => number) =>
  scores.map((score, index) => (index === player ? change(score) : score))

function openClue(state: GameState, { category, row, isHostPlaying }: OpenStep, isDailyDouble: boolean): OpenClue {
  return {
    category,
    row,
    isHostPlaying: isHostPlaying ?? false,
    stake: isDailyDouble ? null : clueValue(state.board, row),
    bettor: isDailyDouble ? state.picker : null,
    locked: [],
    missed: [],
    winner: null,
    answerShown: false,
  }
}

function advance(state: GameState): GameState {
  if (!isLastBoard(state)) return { ...state, board: state.board + 1, played: [] }
  const participants = state.scores
    .flatMap((score, player) => (score > 0 ? [player] : []))
    .sort((one, other) => (state.scores[one] ?? 0) - (state.scores[other] ?? 0))
  if (participants.length === 0) return { ...state, isFinished: true }
  return { ...state, final: { participants, isOpen: false, isHostPlaying: false, answerShown: false, marks: [] } }
}

function applyToFinal(state: GameState, final: FinalClueState, step: Step): GameState {
  switch (step.type) {
    case 'open-final':
      return { ...state, final: { ...final, isOpen: true, isHostPlaying: step.isHostPlaying } }
    case 'show':
      return { ...state, final: { ...final, answerShown: true } }
    case 'mark-final': {
      const { player, bet, isRight } = step
      return {
        ...state,
        scores: withScore(state.scores, player, score => (isRight ? score + bet : score - bet)),
        final: { ...final, marks: [...final.marks, { player, bet, isRight }] },
      }
    }
    case 'close':
      return { ...state, isFinished: true }
    default:
      return state
  }
}

function applyToOpenClue(state: GameState, open: OpenClue, step: Step): GameState {
  const stake = open.stake ?? 0
  switch (step.type) {
    case 'bet':
      return {
        ...state,
        open: { ...open, stake: step.amount, locked: open.isHostPlaying && open.bettor !== null ? [open.bettor] : [] },
      }
    case 'lock':
      return { ...state, open: { ...open, locked: [...open.locked, step.player] } }
    case 'right':
      return {
        ...state,
        scores: withScore(state.scores, step.player, score => score + stake),
        open: { ...open, winner: step.player, answerShown: true },
      }
    case 'wrong': {
      const missed = [...open.missed, step.player]
      const hasEveryoneMissed = open.bettor !== null || missed.length === state.scores.length
      return {
        ...state,
        scores: withScore(state.scores, step.player, score => score - stake),
        open: { ...open, missed, answerShown: open.answerShown || hasEveryoneMissed },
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
    default:
      return state
  }
}

function apply(state: GameState, step: Step, dailyDoubles: CluePosition[][]): GameState {
  if (step.type === 'open') {
    const isDailyDouble = includesPosition(dailyDoubles[state.board] ?? [], step)
    return { ...state, open: openClue(state, step, isDailyDouble) }
  }
  if (step.type === 'correct') {
    return { ...state, scores: withScore(state.scores, step.player, () => step.score) }
  }
  if (step.type === 'advance') return advance(state)
  if (state.final) return applyToFinal(state, state.final, step)
  return state.open ? applyToOpenClue(state, state.open, step) : state
}

export function stateOf(game: Game): GameState {
  const start: GameState = {
    scores: game.players.map(() => 0),
    picker: game.starter,
    board: 0,
    played: [],
    open: null,
    final: null,
    isFinished: false,
  }
  return game.steps.reduce((state, step) => {
    if (!isAllowed(state, step)) throw new Error(`The rules don't allow ${JSON.stringify(step)} here`)
    return apply(state, step, game.dailyDoubles)
  }, start)
}

const withSteps = (game: Game, steps: Step[]): Game => {
  const changed = { ...game, steps }
  return canCountDown(stateOf(changed)) ? changed : { ...changed, countdown: undefined }
}

export const takeStep = (game: Game, step: Step): Game =>
  isAllowed(stateOf(game), step) ? withSteps(game, [...game.steps, step]) : game

export const undoStep = (game: Game): Game => withSteps(game, game.steps.slice(0, -1))

export const setHostPlaying = (game: Game, isHostPlaying: boolean): Game =>
  isClueOpen(stateOf(game)) ? game : { ...game, isHostPlaying }

export function startCountdown(game: Game, now: number): Game {
  const state = stateOf(game)
  if (!canCountDown(state)) return game
  const seconds = state.final ? FINAL_COUNTDOWN_SECONDS : CLUE_COUNTDOWN_SECONDS
  return { ...game, countdown: { seconds, endsAt: now + seconds * 1000 } }
}
