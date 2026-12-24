import { useCallback } from 'react'
import { GameOnBoard } from '../../src/board/GameOnBoard.tsx'
import type { GameView } from '../../src/game/view.ts'
import { ignoreHeldEnter } from '../../src/host/ignoreHeldEnter.ts'
import { PlayerFace } from '../../src/PlayerFace.tsx'
import type { Action } from '../room/messages.ts'
import type { PlayerRoomView } from '../room/room.ts'
import { Buzzer } from './Buzzer.tsx'

type Props = { room: PlayerRoomView; game: GameView; isConnected: boolean; act: (action: Action) => void }

export function PlayerGame({ room, game, isConnected, act }: Props) {
  const player = room.players.findIndex(({ id }) => id === room.you)
  const { open } = game.state
  const { category, row } = open ?? {}
  const canAnswer = open && !open.answerShown && game.clue?.content
  const buzz = useCallback(() => {
    if (category !== undefined && row !== undefined) act({ type: 'buzz', category, row })
  }, [act, category, row])

  return (
    <div className="player-game" onKeyDown={ignoreHeldEnter}>
      <header className="player-bar">
        <PlayerFace player={player} />
        <h1>{room.players[player]?.name}</h1>
        {!isConnected && <strong role="alert">Disconnected. Trying to get back in…</strong>}
        {isConnected && !canAnswer && (
          <button type="button" onClick={() => act({ type: 'leave' })}>Use another name</button>
        )}
      </header>
      <GameOnBoard view={game} />
      {canAnswer && (
        <Buzzer open={open} players={game.players} player={player} isConnected={isConnected} onBuzz={buzz} />
      )}
    </div>
  )
}
