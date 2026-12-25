import { markGameFinished } from '../bank/playedGames.ts'
import { type Game, type Move, makeMove, setHostPlaying, setReadingTime, stateOf, undoStep } from '../game/game.ts'
import { updateSavedResult } from '../history/savedResults.ts'
import { type BoardMessage, type HostMessage, openChannel } from './channel.ts'
import { createDoubleClickGuard } from './doubleClickGuard.ts'
import { createObservable } from './observable.ts'
import { loadGame, saveGame } from './savedGame.ts'

const HOST_LOCK = 'trivia-night:host'
const REFRESH_GRACE_MS = 1000
const BOARD_CHECK_MS = 1000

export type RunningHost = {
  status: 'running'
  game: Game | null
  isBoardConnected: boolean
  canSave: boolean
  hasUnreadableSave: boolean
  areResultsCurrent: boolean
}

export type HostView = { status: 'checking' } | { status: 'elsewhere' } | RunningHost

export function createHostSession() {
  const view = createObservable<HostView>({ status: 'checking' })
  let send: (message: HostMessage) => void = () => {}
  const { noteChange, isSecondClick } = createDoubleClickGuard()
  let answerTimer: number | undefined

  const change = (changes: Partial<RunningHost>) => {
    const current = view.get()
    if (current.status === 'running') view.set({ ...current, ...changes })
  }

  const noteChangeWhenAnswerAppears = (answerAt: number | null) => {
    clearTimeout(answerTimer)
    if (answerAt !== null) answerTimer = window.setTimeout(noteChange, answerAt - Date.now())
  }

  const setGame = (game: Game | null) => {
    if (view.get().status !== 'running') return
    const state = game && stateOf(game)
    noteChange()
    noteChangeWhenAnswerAppears(state?.answerAt ?? null)
    const isGameSaved = saveGame(game)
    const isFinished = state?.final?.phase === 'result'
    const isPlayedMarkSaved = !game || !isFinished || markGameFinished(game)
    const areResultsCurrent = !game || updateSavedResult(game, Date.now())
    change({ game, canSave: isGameSaved && isPlayedMarkSaved, hasUnreadableSave: false, areResultsCurrent })
    send({ type: 'game', game })
  }

  const updateGame = (update: (game: Game) => Game) => {
    const current = view.get()
    if (current.status !== 'running' || !current.game) return false
    const updated = update(current.game)
    if (updated === current.game) return false
    setGame(updated)
    return true
  }

  const start = (game: Game) => setGame({ ...game, id: crypto.randomUUID() })
  const undo = () => updateGame(undoStep)
  const take = (move: Move) => updateGame(game => {
    if (isSecondClick()) {
      const last = game.steps.at(-1)?.type
      if (move.type !== 'close' || (last !== 'right' && last !== 'wrong')) return game
    }
    return makeMove(game, move, Date.now())
  })
  const chooseHostPlaying = (isHostPlaying: boolean) => {
    if (!isSecondClick()) updateGame(game => setHostPlaying(game, isHostPlaying))
  }
  const chooseReadingTime = (hasReadingTime: boolean) => {
    if (!isSecondClick()) updateGame(game => setReadingTime(game, hasReadingTime))
  }
  const discard = () => {
    if (!isSecondClick()) setGame(null)
  }

  const run = () => {
    const channel = openChannel()
    let heardFromBoard = false
    const setConnected = (isBoardConnected: boolean) => {
      const current = view.get()
      if (current.status === 'running' && current.isBoardConnected !== isBoardConnected) change({ isBoardConnected })
    }
    const sendGame = () => {
      const current = view.get()
      if (current.status === 'running') send({ type: 'game', game: current.game })
    }

    send = message => channel.postMessage(message)
    channel.onmessage = ({ data }: MessageEvent<BoardMessage>) => {
      heardFromBoard = true
      setConnected(true)
      if (data.type === 'board-opened') sendGame()
    }
    const { game, isUnreadable, canSave } = loadGame('host')
    const areResultsCurrent = !game || updateSavedResult(game, Date.now())
    view.set({ status: 'running', game, isBoardConnected: false, canSave, hasUnreadableSave: isUnreadable, areResultsCurrent })
    sendGame()
    send({ type: 'is-board-there' })
    setInterval(() => {
      setConnected(heardFromBoard)
      heardFromBoard = false
      send({ type: 'is-board-there' })
    }, BOARD_CHECK_MS)
  }

  const claim = async () => {
    view.set({ status: 'checking' })
    const holdUntilWindowCloses = () => {
      run()
      return new Promise<never>(() => {})
    }
    try {
      await navigator.locks.request(HOST_LOCK, { signal: AbortSignal.timeout(REFRESH_GRACE_MS) }, holdUntilWindowCloses)
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'TimeoutError')) throw error
      view.set({ status: 'elsewhere' })
    }
  }

  void claim()
  return { view, claim, start, take, undo, chooseHostPlaying, chooseReadingTime, discard }
}

export type HostSession = ReturnType<typeof createHostSession>
