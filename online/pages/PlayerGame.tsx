import { useCallback } from 'react'
import { GameOnBoard } from '../../src/board/GameOnBoard.tsx'
import { type CluePosition, MIN_BET, isPicking, maximumFinalBet } from '../../src/game/game.ts'
import { money } from '../../src/game/money.ts'
import { moodOf } from '../../src/game/moods.ts'
import type { GameView } from '../../src/game/view.ts'
import { BetForm } from '../../src/host/BetForm.tsx'
import { ignoreHeldEnter } from '../../src/host/ignoreHeldEnter.ts'
import { PlayerFace } from '../../src/PlayerFace.tsx'
import type { WrittenAnswer } from '../room/finalEntries.ts'
import type { Action } from '../room/messages.ts'
import type { PlayerRoomView } from '../room/room.ts'
import { AnswerForm } from './AnswerForm.tsx'
import { Buzzer } from './Buzzer.tsx'
import { HostGone } from './HostGone.tsx'

type Props = { code: string; room: PlayerRoomView; game: GameView; isConnected: boolean; act: (action: Action) => boolean }

export function PlayerGame({ code, room, game, isConnected, act }: Props) {
  const player = room.players.findIndex(({ id }) => id === room.you)
  const { open, final } = game.state
  const { category, row } = open ?? {}
  const canAnswer = open && !open.answerShown && game.clue?.content
  const isBetting = open?.dailyDouble?.player === player && open.dailyDouble.bet === null
  const isInFinal = (final?.phase === 'category' || final?.phase === 'writing') && final.order.includes(player)
  const finalBet = room.finalEntry?.bet ?? null
  const canPick = game.isHostPlaying && isPicking(game.state, player) && isConnected && room.isHostConnected

  const buzz = useCallback(() => {
    if (category !== undefined && row !== undefined) act({ type: 'buzz', category, row })
  }, [act, category, row])
  const pick = (position: CluePosition) => act({ type: 'pick', ...position })
  const sendAnswer = useCallback((answer: WrittenAnswer) => act({ type: 'final-answer', ...answer }), [act])

  return (
    <div className="player-game" onKeyDown={ignoreHeldEnter}>
      <header className="player-bar">
        <PlayerFace look={game.looks[player]!} mood={moodOf(game.state, player)} />
        <h1>{room.players[player]?.name}</h1>
        {!isConnected && <strong role="alert">Disconnected. Trying to get back in…</strong>}
        {isConnected && !room.isHostConnected && <HostGone code={code} />}
        {canPick && <strong className="pick-prompt" role="status">Pick a clue</strong>}
        {isConnected && !canAnswer && !isBetting && !isInFinal && (
          <button type="button" onClick={() => act({ type: 'leave' })}>Use another name</button>
        )}
      </header>
      <GameOnBoard view={game} hasBuzzers isConnected={isConnected} onPick={canPick ? pick : undefined} />
      {canAnswer && (
        <Buzzer open={open} players={game.players} player={player} isConnected={isConnected} onBuzz={buzz} />
      )}
      {isBetting && (
        <fieldset className="entry-area" disabled={!isConnected}>
          <BetForm
            minimum={MIN_BET}
            maximum={open.dailyDouble!.maximum}
            submitLabel="Bet and see the clue"
            onBet={amount => act({ type: 'daily-double-bet', category: open.category, row: open.row, amount })}
          />
        </fieldset>
      )}
      {isInFinal && final.phase === 'category' && (
        <fieldset className="entry-area" disabled={!isConnected}>
          <BetForm
            note={finalBet === null ? undefined : `You’ve bet ${money(finalBet)}. You can change it until the clue opens.`}
            minimum={0}
            maximum={maximumFinalBet(game.state, player)}
            submitLabel={finalBet === null ? 'Place bet' : 'Change bet'}
            onBet={amount => act({ type: 'final-bet', amount })}
          />
        </fieldset>
      )}
      {isInFinal && final.phase === 'writing' && room.finalEntry && (
        <div className="entry-area">
          <AnswerForm entry={room.finalEntry} endsAt={final.endsAt} isConnected={isConnected} onAnswer={sendAnswer} />
        </div>
      )}
    </div>
  )
}
