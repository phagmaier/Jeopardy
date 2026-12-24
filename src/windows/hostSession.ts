import { markGamePlayed } from '../bank/playedGames.ts'
import { type Game, type Step, setHostPlaying, startCountdown, stateOf, takeStep, undoStep } from '../game/game.ts'
import { type BoardMessage, type HostMessage, openChannel } from './channel.ts'
import { createObservable } from './observable.ts'
import { loadGame, saveGame } from './savedGame.ts'

const HOST_LOCK = 'trivia-night:host'
const REFRESH_GRACE_MS = 1000
const BOARD_CHECK_MS = 1000
const DOUBLE_CLICK_MS = 500

export type RunningHost = {
  status: 'running'
  game: Game | null
  isBoardConnected: boolean
  canSave: boolean
  hasUnreadableSave: boolean
}

export type HostView = { status: 'checking' } | { status: 'elsewhere' } | RunningHost

export function createHostSession() {
  const view = createObservable<HostView>({ status: 'checking' })
  let send: (message: HostMessage) => void = () => {}
  let changedAt = -Infinity

  const change = (changes: Partial<RunningHost>) => {
    const current = view.get()
    if (current.status === 'running') view.set({ ...current, ...changes })
  }

  const setGame = (game: Game | null) => {
    if (view.get().status !== 'running') return
    changedAt = performance.now()
    const isGameSaved = saveGame(game)
    const isFinishSaved = !game || !stateOf(game).isFinished || markGamePlayed(game.gameNumber)
    change({ game, canSave: isGameSaved && isFinishSaved, hasUnreadableSave: false })
    send({ type: 'game', game })
  }

  const isSecondClick = () => performance.now() - changedAt < DOUBLE_CLICK_MS

  const updateGame = (update: (game: Game) => Game) => {
    const current = view.get()
    if (current.status !== 'running' || !current.game) return
    const updated = update(current.game)
    if (updated !== current.game) setGame(updated)
  }

  const start = (game: Game) => setGame(game)
  const undo = () => updateGame(undoStep)
  const take = (step: Step) => {
    if (!isSecondClick()) updateGame(game => takeStep(game, step))
  }
  const chooseHostPlaying = (isHostPlaying: boolean) => {
    if (!isSecondClick()) updateGame(game => setHostPlaying(game, isHostPlaying))
  }
  const countDown = () => {
    if (!isSecondClick()) updateGame(game => startCountdown(game, Date.now()))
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
    const { game, isUnreadable } = loadGame()
    view.set({ status: 'running', game, isBoardConnected: false, canSave: !game || saveGame(game), hasUnreadableSave: isUnreadable })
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
  return { view, claim, start, take, undo, chooseHostPlaying, countDown, discard }
}

export type HostSession = ReturnType<typeof createHostSession>
