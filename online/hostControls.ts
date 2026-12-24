import { ONLINE_KEY, markGamePlayed } from '../src/bank/playedGames.ts'
import type { HostControls } from '../src/host/hostControls.ts'
import { createDoubleClickGuard } from '../src/windows/doubleClickGuard.ts'
import type { Action } from './room/messages.ts'
import type { RoomConnection } from './roomConnection.ts'

export function createHostControls({ view, act }: RoomConnection): HostControls {
  const { noteChange, isSecondClick } = createDoubleClickGuard()
  let seenStep: number | undefined
  let seenHostPlaying: boolean | undefined

  const hostRoom = () => {
    const { room } = view.get()
    return room?.role === 'host' ? room : undefined
  }
  const currentStep = () => hostRoom()?.game?.step

  const actOnGame = (actionAfter: (step: number) => Action) => {
    const step = currentStep()
    return step !== undefined && act(actionAfter(step))
  }

  view.subscribe(() => {
    const room = hostRoom()
    if (room?.game?.state.final?.phase === 'result') markGamePlayed(room.gameNumber, ONLINE_KEY)
    const { step, isHostPlaying } = room?.game ?? {}
    if (seenStep === step && seenHostPlaying === isHostPlaying) return
    seenStep = step
    seenHostPlaying = isHostPlaying
    noteChange()
  })

  return {
    take: move => !isSecondClick() && actOnGame(after => ({ type: 'move', after, move })),
    undo: () => {
      actOnGame(after => ({ type: 'undo', after }))
    },
    chooseHostPlaying: isHostPlaying => {
      if (!isSecondClick()) act({ type: 'host-playing', isHostPlaying })
    },
    discard: () => {
      if (!isSecondClick()) actOnGame(after => ({ type: 'discard', after }))
    },
  }
}
