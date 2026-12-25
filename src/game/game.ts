import type { Look } from './looks.ts'

export const CATEGORY_COUNT = 6
const FIRST_VALUES = [200, 400, 600, 800, 1000]
export const CLUE_VALUES = [FIRST_VALUES, FIRST_VALUES.map(value => value * 2)] as const
export const MIN_BET = 5
export const READING_SECONDS = 3
export const FINAL_SECONDS = 30
export const ANSWER_COUNTDOWN_SECONDS = 3
export const ROW_COUNT = FIRST_VALUES.length
const BOARD_SIZE = CATEGORY_COUNT * ROW_COUNT
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6

export type Board = 0 | 1
export type CluePosition = { category: number; row: number }

export type Step = { answerAt?: number } & (
  | ({ type: 'open'; isHostPlaying?: boolean; hasReadingTime?: boolean; openedAt?: number } & CluePosition)
  | { type: 'countdown'; startedAt: number }
  | { type: 'final'; startedAt: number; isHostPlaying: boolean }
  | { type: 'bet'; amount: number; placedAt?: number }
  | { type: 'open-buzzers' }
  | { type: 'buzz'; player: number; buzzedAt?: number }
  | { type: 'lock'; player: number }
  | { type: 'next-speaker' }
  | { type: 'show' }
  | { type: 'right'; player: number }
  | { type: 'wrong'; player: number; markedAt?: number }
  | { type: 'nobody' }
  | { type: 'close' }
  | { type: 'correct'; player: number; score: number }
)

export type Move =
  | ({ type: 'open' } & CluePosition)
  | { type: 'final' }
  | { type: 'bet'; amount: number }
  | { type: 'lock' | 'right' | 'wrong'; player: number }
  | { type: 'next-speaker' | 'show' | 'nobody' | 'close' }
  | { type: 'correct'; player: number; score: number }

const RULE_SETS = {
  classic: { clueSeconds: 10, isMissFree: false, finalAllowance: 0 },
  family: { clueSeconds: 15, isMissFree: true, finalAllowance: 1000 },
}
export const RULES = ['classic', 'family'] as const
export const GAME_LENGTHS = ['full', 'short'] as const
const LAST_BOARD: Record<GameOptions['length'], Board> = { full: 1, short: 0 }

export type GameOptions = {
  isHostPlaying: boolean
  hasReadingTime: boolean
  rules: (typeof RULES)[number]
  length: (typeof GAME_LENGTHS)[number]
}

export const DEFAULT_OPTIONS: GameOptions = { isHostPlaying: false, hasReadingTime: false, rules: 'classic', length: 'full' }

export type Game = GameOptions & {
  version: 1
  id?: string
  gameNumber: number
  players: string[]
  looks?: Look[]
  starter: number
  dailyDoubles: [CluePosition[], CluePosition[]]
  steps: Step[]
}

export type OpenClue = CluePosition & {
  board: Board
  dailyDouble: { player: number; maximum: number; bet: number | null } | null
  isHostPlaying: boolean
  seconds: number
  isMissFree: boolean
  buzzersOpenAt: number | null
  buzzed: number | null
  locked: number[]
  turnsTaken: number
  missed: number[]
  winner: number | null
  answerShown: boolean
  endsAt: number | null
}

export type Final =
  | { phase: 'category'; order: number[] }
  | { phase: 'writing'; order: number[]; endsAt: number; isHostPlaying: boolean }
  | { phase: 'marking'; order: number[]; bet: number | null; isHostPlaying: boolean }
  | { phase: 'result'; winners: number[]; skipped: boolean }

export type Mark = { player: number; isRight: boolean; amount: number }

export type GameState = {
  rules: GameOptions['rules']
  board: Board
  scores: number[]
  picker: number
  played: CluePosition[]
  open: OpenClue | null
  final: Final | null
  answerAt: number | null
  mark: Mark | null
}

export const clueValue = (open: OpenClue) => open.dailyDouble?.bet ?? CLUE_VALUES[open.board][open.row] ?? 0

export const missCost = (open: OpenClue) => (open.isMissFree ? 0 : clueValue(open))

export const includesClue = (positions: CluePosition[], { category, row }: CluePosition) =>
  positions.some(clue => clue.category === category && clue.row === row)

export const isPlayed = (state: GameState, position: CluePosition) => includesClue(state.played, position)

function result(scores: number[], skipped: boolean): Final {
  const highest = Math.max(...scores)
  const winners = scores.flatMap((score, player) => score === highest ? [player] : [])
  return { phase: 'result', winners, skipped }
}

export const finalAllowance = ({ rules }: Pick<GameState, 'rules'>) => RULE_SETS[rules].finalAllowance

export const maximumFinalBet = ({ rules, scores }: Pick<GameState, 'rules' | 'scores'>, player: number) =>
  Math.max(scores[player] ?? 0, finalAllowance({ rules }))

function finalCategory({ rules, scores }: Pick<GameState, 'rules' | 'scores'>): Final {
  const order = [...scores.keys()].filter(player => maximumFinalBet({ rules, scores }, player) > 0)
  order.sort((a, b) => scores[a]! - scores[b]!)
  return order.length ? { phase: 'category', order } : result(scores, true)
}

export const betweenClues = ({ open, final }: GameState) =>
  !open && (!final || final.phase === 'category')

export const isPicking = ({ open, final, picker }: GameState, player: number) =>
  !open && !final && picker === player

const isAnswerShown = ({ open, final }: GameState) => open?.answerShown === true || final?.phase === 'marking'

export const isAnswerComing = ({ answerAt }: GameState, now: number) => answerAt !== null && now < answerAt

export const isAnswerVisible = (state: GameState, now: number) => isAnswerShown(state) && !isAnswerComing(state, now)

export const canLockIn = (open: OpenClue, player: number) =>
  !open.dailyDouble && open.isHostPlaying && !open.answerShown && !open.locked.includes(player)

export const speakerIn = ({ answerShown, buzzed, locked, turnsTaken }: OpenClue) =>
  answerShown ? undefined : buzzed ?? locked[turnsTaken]

export const waitingToSpeak = ({ answerShown, locked, turnsTaken }: OpenClue) => (answerShown ? [] : locked.slice(turnsTaken + 1))

export function nextToMark(open: OpenClue) {
  if (!open.answerShown || open.winner !== null) return undefined
  if (open.dailyDouble) return open.missed.length === 0 ? open.dailyDouble.player : undefined
  return open.locked.find(player => !open.missed.includes(player))
}

export function canMark(open: OpenClue, player: number) {
  if (open.isHostPlaying) return nextToMark(open) === player
  if (open.answerShown || open.missed.includes(player)) return false
  return !open.dailyDouble || (open.dailyDouble.bet !== null && open.dailyDouble.player === player)
}

export const haveBuzzersOpened = ({ buzzersOpenAt }: OpenClue, now: number) => buzzersOpenAt !== null && now >= buzzersOpenAt

export const canBuzzOnceOpen = (open: OpenClue, player: number) =>
  open.buzzersOpenAt !== null && open.buzzed === null && !open.answerShown &&
  (open.isHostPlaying ? canLockIn(open, player) : canMark(open, player))

export const namesThatCanBuzz = (open: OpenClue, players: string[]) =>
  players.filter((_, player) => canBuzzOnceOpen(open, player))

export const canSteal = (open: OpenClue, player: number) =>
  !open.isHostPlaying && open.missed.length > 0 && canBuzzOnceOpen(open, player)

export const canClose = (open: OpenClue) => open.answerShown && nextToMark(open) === undefined

const isIndexBelow = (index: number, limit: number) =>
  Number.isInteger(index) && index >= 0 && index < limit

const isTimeOrMissing = (time: number | undefined) => time === undefined || Number.isSafeInteger(time)

function isAllowed(state: GameState, step: Step): boolean {
  const { open, final } = state
  const isPlayer = (player: number) => isIndexBelow(player, state.scores.length)
  if (!isTimeOrMissing(step.answerAt)) return false
  switch (step.type) {
    case 'countdown':
      return open !== null && !open.answerShown && open.dailyDouble?.bet !== null &&
        open.endsAt === null && Number.isSafeInteger(step.startedAt)
    case 'final':
      return final?.phase === 'category' && Number.isSafeInteger(step.startedAt) && typeof step.isHostPlaying === 'boolean'
    case 'open':
      return (
        open === null && !final &&
        isIndexBelow(step.category, CATEGORY_COUNT) &&
        isIndexBelow(step.row, ROW_COUNT) &&
        !isPlayed(state, step) &&
        isTimeOrMissing(step.openedAt)
      )
    case 'bet':
      if (!Number.isSafeInteger(step.amount) || !isTimeOrMissing(step.placedAt)) return false
      if (final?.phase === 'marking') {
        return final.bet === null && step.amount >= 0 && step.amount <= maximumFinalBet(state, final.order[0]!)
      }
      return open?.dailyDouble?.bet === null && step.amount >= MIN_BET && step.amount <= open.dailyDouble.maximum
    case 'open-buzzers':
      return open !== null && !open.dailyDouble && open.buzzersOpenAt === null && !open.answerShown
    case 'buzz':
      return open !== null && isPlayer(step.player) && canBuzzOnceOpen(open, step.player) && isTimeOrMissing(step.buzzedAt)
    case 'lock':
      return open !== null && isPlayer(step.player) && canLockIn(open, step.player)
    case 'next-speaker':
      return open !== null && waitingToSpeak(open).length > 0
    case 'show':
      if (final) return final.phase === 'writing'
      return open !== null && open.isHostPlaying && !open.answerShown && open.dailyDouble?.bet !== null
    case 'right':
    case 'wrong':
      if (step.type === 'wrong' && !isTimeOrMissing(step.markedAt)) return false
      if (final) return final.phase === 'marking' && final.bet !== null && step.player === final.order[0]
      return open !== null && isPlayer(step.player) && canMark(open, step.player)
    case 'nobody':
      return open !== null && !open.dailyDouble && !open.isHostPlaying && !open.answerShown
    case 'close':
      return open !== null && canClose(open)
    case 'correct':
      return (
        (betweenClues(state) || (final?.phase === 'result' && final.skipped)) &&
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

const clueEnd = (startsAt: number | null, seconds: number) => (startsAt === null ? null : startsAt + seconds * 1000)

function apply(state: GameState, step: Step, { dailyDoubles, rules, length }: Game): GameState {
  const { open, board, picker, final } = state
  if (step.type === 'open') {
    const { category, row, isHostPlaying = false, hasReadingTime = false, openedAt } = step
    const dailyDouble = includesClue(dailyDoubles[board], step)
      ? { player: picker, maximum: Math.max(state.scores[picker] ?? 0, ...CLUE_VALUES[board]), bet: null }
      : null
    const delay = isHostPlaying || hasReadingTime ? READING_SECONDS * 1000 : 0
    const buzzersOpenAt = dailyDouble || openedAt === undefined ? null : openedAt + delay
    const { clueSeconds: seconds, isMissFree } = RULE_SETS[rules]
    return {
      ...state,
      open: {
        board, category, row, dailyDouble, isHostPlaying, seconds, isMissFree: isMissFree && !dailyDouble, buzzersOpenAt, buzzed: null,
        locked: [], turnsTaken: 0, missed: [], winner: null, answerShown: false, endsAt: clueEnd(buzzersOpenAt, seconds),
      },
    }
  }
  if (step.type === 'correct') {
    const scores = withScore(state.scores, step.player, () => step.score)
    return { ...state, scores, final: final ? finalCategory({ rules, scores }) : null }
  }
  if (step.type === 'final' && final?.phase === 'category') {
    const endsAt = step.startedAt + FINAL_SECONDS * 1000
    return { ...state, final: { phase: 'writing', order: final.order, isHostPlaying: step.isHostPlaying, endsAt } }
  }
  if (final?.phase === 'writing') {
    const { order, isHostPlaying } = final
    return { ...state, final: { phase: 'marking', order, bet: null, isHostPlaying } }
  }
  if (final?.phase === 'marking') {
    if (step.type === 'bet') return { ...state, final: { ...final, bet: step.amount } }
    const change = step.type === 'right' ? final.bet! : -final.bet!
    const scores = withScore(state.scores, final.order[0]!, score => score + change)
    const order = final.order.slice(1)
    return { ...state, scores, final: order.length ? { ...final, order, bet: null } : result(scores, false) }
  }
  if (!open || step.type === 'final') return state
  switch (step.type) {
    case 'countdown':
      return { ...state, open: { ...open, endsAt: clueEnd(step.startedAt, open.seconds) } }
    case 'bet':
      if (!open.dailyDouble) return state
      return {
        ...state,
        open: {
          ...open,
          dailyDouble: { ...open.dailyDouble, bet: step.amount },
          endsAt: clueEnd(step.placedAt ?? null, open.seconds),
        },
      }
    case 'open-buzzers':
      return { ...state, open: { ...open, buzzersOpenAt: 0 } }
    case 'buzz':
    case 'lock':
      return {
        ...state,
        open: open.isHostPlaying ? { ...open, locked: [...open.locked, step.player] } : { ...open, buzzed: step.player },
      }
    case 'next-speaker':
      return { ...state, open: { ...open, turnsTaken: open.turnsTaken + 1 } }
    case 'right':
      return {
        ...state,
        scores: withScore(state.scores, step.player, score => score + clueValue(open)),
        open: { ...open, winner: step.player, buzzed: null, answerShown: true },
      }
    case 'wrong': {
      const missed = [...open.missed, step.player]
      const buzzed = open.buzzed === step.player ? null : open.buzzed
      const answerShown = open.answerShown || open.dailyDouble !== null || missed.length === state.scores.length
      return {
        ...state,
        scores: withScore(state.scores, step.player, score => score - missCost(open)),
        open: { ...open, missed, buzzed, answerShown },
      }
    }
    case 'show':
    case 'nobody':
      return { ...state, open: { ...open, buzzed: null, answerShown: true } }
    case 'close': {
      const isBoardDone = state.played.length === BOARD_SIZE - 1
      const isLastBoard = board === LAST_BOARD[length]
      const advance = isBoardDone && !isLastBoard
      return {
        ...state,
        board: advance ? 1 : board,
        picker: open.winner ?? picker,
        played: advance ? [] : [...state.played, { category: open.category, row: open.row }],
        open: null,
        final: isBoardDone && isLastBoard ? finalCategory(state) : null,
      }
    }
  }
}

function answerTime(before: GameState, after: GameState, step: Step): number | null {
  if (!isAnswerShown(after)) return null
  if (isAnswerShown(before)) return before.answerAt
  return step.answerAt ?? null
}

function markFrom({ open, final }: GameState, step: Step): Mark | null {
  if (step.type !== 'right' && step.type !== 'wrong') return null
  const isRight = step.type === 'right'
  const amount = final?.phase === 'marking' ? final.bet : open && (isRight ? clueValue(open) : missCost(open))
  return amount === null ? null : { player: step.player, isRight, amount }
}

export function statesOf(game: Game): GameState[] {
  const start: GameState = {
    rules: game.rules,
    board: 0,
    scores: game.players.map(() => 0),
    picker: game.starter,
    played: [],
    open: null,
    final: null,
    answerAt: null,
    mark: null,
  }
  const states = [start]
  game.steps.forEach(step => {
    const state = states.at(-1)!
    if (!isAllowed(state, step)) throw new Error(`The rules don't allow ${JSON.stringify(step)} here`)
    const next = apply(state, step, game)
    states.push({ ...next, answerAt: answerTime(state, next, step), mark: markFrom(state, step) })
  })
  return states
}

export const stateOf = (game: Game): GameState => statesOf(game).at(-1)!

export const takeStep = (game: Game, step: Step): Game =>
  isAllowed(stateOf(game), step) ? { ...game, steps: [...game.steps, step] } : game

function stepFor({ isHostPlaying, hasReadingTime }: Game, move: Move, now: number): Step {
  switch (move.type) {
    case 'open':
      return { ...move, isHostPlaying, hasReadingTime, openedAt: now }
    case 'bet':
      return { ...move, placedAt: now }
    case 'wrong':
      return { type: 'wrong', player: move.player, markedAt: now }
    case 'final':
      return { type: 'final', startedAt: now, isHostPlaying }
    default:
      return move
  }
}

export function makeMove(game: Game, move: Move, now: number, answerCountdownSeconds = ANSWER_COUNTDOWN_SECONDS): Game {
  const before = stateOf(game)
  if (isAnswerComing(before, now)) return game
  const step = stepFor(game, move, now)
  const moved = takeStep(game, step)
  const showsAnswer = !isAnswerShown(before) && isAnswerShown(stateOf(moved))
  return showsAnswer ? takeStep(game, { ...step, answerAt: now + answerCountdownSeconds * 1000 }) : moved
}

export function undoStep(game: Game): Game {
  const last = game.steps.at(-1)
  const steps = game.steps.slice(0, -1)
  const [first, second] = game.dailyDoubles
  if (first.length === 0 && last?.type === 'open' && last.row > 0 && stateOf(game).board === 0) {
    return { ...game, steps, dailyDoubles: [[{ category: last.category, row: last.row }], second] }
  }
  return { ...game, steps }
}

export function undoSeenStep(game: Game, seenSteps: number): Game {
  const stepsSince = game.steps.slice(seenSteps)
  const undone = undoStep({ ...game, steps: game.steps.slice(0, seenSteps) })
  return stepsSince.reduce((earlier, step) => takeStep(earlier, step), undone)
}

export const revealsAnswer = ({ type }: Move) => type === 'show' || type === 'nobody'

export const setHostPlaying = (game: Game, isHostPlaying: boolean): Game =>
  betweenClues(stateOf(game)) ? { ...game, isHostPlaying } : game

export const setReadingTime = (game: Game, hasReadingTime: boolean): Game =>
  betweenClues(stateOf(game)) ? { ...game, hasReadingTime } : game
