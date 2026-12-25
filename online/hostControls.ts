import { ONLINE_KEY, markGamePlayed } from '../src/bank/playedGames.ts'
import { revealsAnswer } from '../src/game/game.ts'
import type { HostControls } from '../src/host/hostControls.ts'
import { createDoubleClickGuard } from '../src/windows/doubleClickGuard.ts'
import type { Action } from './room/messages.ts'
import type { RoomConnection } from './roomConnection.ts'

export type OnlineHostControls = HostControls & { showEntry: () => void }

export function createHostControls({ view, act }: RoomConnection): OnlineHostControls {
  const sinceScreenReplaced = createDoubleClickGuard()
  const sinceAnyChange = createDoubleClickGuard()
  let seenRevision: number | undefined
  let seenScreen: string | undefined

  const hostRoom = () => {
    const { room } = view.get()
    return room?.role === 'host' ? room : undefined
  }

  const actOnGame = (actionAfter: (revision: number) => Action) => {
    const room = hostRoom()
    return room?.game ? act(actionAfter(room.revision)) : false
  }

  view.subscribe(() => {
    const room = hostRoom()
    if (room?.game?.state.final?.phase === 'result') markGamePlayed(room.gameNumber, ONLINE_KEY)
    const { revision, hostRevision, game } = room ?? {}
    const open = game?.state.open
    const screen = JSON.stringify([hostRevision, game?.isHostPlaying, game?.hasReadingTime, Boolean(open), open?.dailyDouble?.bet, game?.isAnswerComing])
    const isScreenReplaced = seenScreen !== screen
    if (seenRevision === revision && !isScreenReplaced) return
    seenRevision = revision
    seenScreen = screen
    sinceAnyChange.noteChange()
    if (isScreenReplaced) sinceScreenReplaced.noteChange()
  })

  return {
    take: move => {
      const { isSecondClick } = revealsAnswer(move) ? sinceAnyChange : sinceScreenReplaced
      if (move.type !== 'lock' && isSecondClick()) {
        if (move.type !== 'close' || !hostRoom()?.game?.state.mark) return false
      }
      return actOnGame(after => ({ type: 'move', after, move }))
    },
    showEntry: () => {
      if (!sinceScreenReplaced.isSecondClick()) actOnGame(after => ({ type: 'show-entry', after }))
    },
    undo: () => {
      actOnGame(after => ({ type: 'undo', after }))
    },
    chooseHostPlaying: isHostPlaying => {
      if (!sinceScreenReplaced.isSecondClick()) act({ type: 'host-playing', isHostPlaying })
    },
    chooseReadingTime: hasReadingTime => {
      if (!sinceScreenReplaced.isSecondClick()) act({ type: 'reading-time', hasReadingTime })
    },
    discard: () => {
      if (!sinceScreenReplaced.isSecondClick()) actOnGame(after => ({ type: 'discard', after }))
    },
  }
}
