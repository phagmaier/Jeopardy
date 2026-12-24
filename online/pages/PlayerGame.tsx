import { GameOnBoard } from '../../src/board/GameOnBoard.tsx'
import type { GameView } from '../../src/game/view.ts'
import { PlayerFace } from '../../src/PlayerFace.tsx'
import type { Action } from '../room/messages.ts'
import type { PlayerRoomView } from '../room/room.ts'

type Props = { room: PlayerRoomView; game: GameView; isConnected: boolean; act: (action: Action) => void }

export function PlayerGame({ room, game, isConnected, act }: Props) {
  const player = room.players.findIndex(({ id }) => id === room.you)
  return (
    <div className="player-game">
      <header className="player-bar">
        <PlayerFace player={player} />
        <h1>{room.players[player]?.name}</h1>
        {isConnected ? (
          <button type="button" onClick={() => act({ type: 'leave' })}>Use another name</button>
        ) : <strong role="alert">Disconnected. Trying to get back in…</strong>}
      </header>
      <GameOnBoard view={game} />
    </div>
  )
}
