import { ONLINE_KEY, markGamePlayed } from '../src/bank/playedGames.ts'
import { revealsAnswer } from '../src/game/game.ts'
import type { HostControls } from '../src/host/hostControls.ts'
import { createDoubleClickGuard } from '../src/windows/doubleClickGuard.ts'
import type { Action } from './room/messages.ts'
import type { RoomConnection } from './roomConnection.ts'

export function createHostControls({ view, act }: RoomConnection): HostControls {
  const sinceHostChange = createDoubleClickGuard()
  const sinceAnyChange = createDoubleClickGuard()
  let seenRevision: number | undefined
  let seenHostRevision: number | undefined
  let seenHostPlaying: boolean | undefined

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
    const isHostPlaying = game?.isHostPlaying
    const hasHostChange = seenHostRevision !== hostRevision || seenHostPlaying !== isHostPlaying
    if (seenRevision === revision && !hasHostChange) return
    seenRevision = revision
    seenHostRevision = hostRevision
    seenHostPlaying = isHostPlaying
    sinceAnyChange.noteChange()
    if (hasHostChange) sinceHostChange.noteChange()
  })

  return {
    take: move => {
      const { isSecondClick } = revealsAnswer(move) ? sinceAnyChange : sinceHostChange
      if (move.type !== 'lock' && isSecondClick()) return false
      return actOnGame(after => ({ type: 'move', after, move }))
    },
    undo: () => {
      actOnGame(after => ({ type: 'undo', after }))
    },
    chooseHostPlaying: isHostPlaying => {
      if (!sinceHostChange.isSecondClick()) act({ type: 'host-playing', isHostPlaying })
    },
    discard: () => {
      if (!sinceHostChange.isSecondClick()) actOnGame(after => ({ type: 'discard', after }))
    },
  }
}
