import { GameOnBoard } from '../../src/board/GameOnBoard.tsx'
import { useFullScreenKey } from '../../src/board/useFullScreenKey.ts'
import type { BoardRoomView } from '../room/room.ts'
import { HostGone } from './HostGone.tsx'
import { QrCode } from './QrCode.tsx'

type Props = { code: string; room: BoardRoomView; isConnected: boolean }

export function BoardScreen({ code, room, isConnected }: Props) {
  useFullScreenKey()
  const link = `${location.origin}/${code}`
  return (
    <>
      {!isConnected && <p className="board-offline" role="alert">Disconnected. Trying to get back in…</p>}
      {isConnected && !room.isHostConnected && <HostGone className="board-offline" />}
      {room.game ? <GameOnBoard view={room.game} hasBuzzers isConnected={isConnected} /> : (
        <main className="board board-message">
          <QrCode text={link} label={`QR code for ${link}`} />
          <div>
            <h1>Join with code {code}</h1>
            <p>{link}</p>
            <p className="fullscreen-hint">Press <kbd>F</kbd> for full screen</p>
          </div>
        </main>
      )}
    </>
  )
}
