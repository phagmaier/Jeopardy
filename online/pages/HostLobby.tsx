import { useRef, useState } from 'react'
import { ONLINE_KEY, loadPlayedGames } from '../../src/bank/playedGames.ts'
import { MAX_PLAYERS, READING_SECONDS } from '../../src/game/game.ts'
import { GameOptionChoices } from '../../src/host/GameOptionChoices.tsx'
import { ReadingTimeOption } from '../../src/host/ReadingTimeOption.tsx'
import { useFocusWhenLost } from '../../src/host/useFocusWhenLost.ts'
import { StarterChoice } from '../../src/StarterChoice.tsx'
import { LookPicker } from '../../src/LookPicker.tsx'
import type { Action } from '../room/messages.ts'
import { type HostRoomView, looksOfOthers, nameProblem } from '../room/room.ts'
import { AddNameForm } from './AddNameForm.tsx'
import { GameChoice } from './GameChoice.tsx'
import { Invite } from './Invite.tsx'
import { NameField } from './NameField.tsx'
import { connectionLabel } from './connectionLabel.ts'
import { useGameNumbers } from './useGameNumbers.ts'

type Props = { code: string; room: HostRoomView; problem: string | null; act: (action: Action) => void }

export function HostLobby({ code, room, problem, act }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useFocusWhenLost(heading, room.players.length)
  const { gameNumbers } = useGameNumbers()
  const [playedGames] = useState(() => loadPlayedGames(ONLINE_KEY))
  const { players, gameNumber, starterId, isHostPlaying, hasReadingTime, rules, length, hasLostGame } = room
  const [renameProblems, setRenameProblems] = useState<Record<number, string | null>>({})
  const renameProblem = players.map(({ id }) => renameProblems[id]).find(Boolean)

  const noteRename = (player: number, found: string | null) => setRenameProblems(noted => ({ ...noted, [player]: found }))
  const rename = (player: number, name: string) => {
    const found = nameProblem(players.filter(({ id }) => id !== player), name)
    noteRename(player, found)
    if (!found) act({ type: 'rename', player, name })
    return !found
  }

  const start = () => {
    if (renameProblem) return
    const isReplay = playedGames.includes(gameNumber)
    if (!isReplay || confirm(`Game ${gameNumber} has been played before. Play it again?`)) act({ type: 'start' })
  }

  return (
    <main className="lobby host-lobby">
      <Invite code={code} />
      <section className="panel setup">
        <div className="setup-heading">
          <h1 ref={heading} tabIndex={-1}>Who’s playing?</h1>
          <label className="game-choice">
            <strong>Game</strong>
            <GameChoice
              gameNumbers={gameNumbers.length ? gameNumbers : [gameNumber]}
              playedGames={playedGames}
              chosen={gameNumber}
              onChoose={number => act({ type: 'choose-game', gameNumber: number })}
            />
          </label>
        </div>
        <p>Names appear as people join. Add anyone who has no device.</p>
        {hasLostGame && (
          <p className="online-notice" role="status">
            The game that was running can’t continue, because the site has been updated since it started. You can start a new one.
          </p>
        )}
        {players.length > 0 && (
          <ul className="roster" aria-label="Names">
            {players.map(player => (
              <li key={player.id} className="setup-row">
                <LookPicker
                  name={player.name}
                  look={player.look}
                  others={looksOfOthers(players, player.id)}
                  onChooseAvatar={avatar => act({ type: 'choose-avatar', player: player.id, avatar })}
                  onChooseColor={color => act({ type: 'choose-color', player: player.id, color })}
                />
                <NameField
                  name={player.name}
                  onRename={name => rename(player.id, name)}
                  onEdit={() => noteRename(player.id, null)}
                />
                <small>{connectionLabel(player)}</small>
                <StarterChoice
                  label={player.name}
                  isStarter={player.id === starterId}
                  onChoose={() => act({ type: 'starter', player: player.id })}
                />
                <button
                  type="button"
                  className="remove"
                  aria-label={`Remove ${player.name}`}
                  onClick={() => act({ type: 'remove', player: player.id })}
                >×</button>
              </li>
            ))}
          </ul>
        )}
        {players.length < MAX_PLAYERS && <AddNameForm players={players} onAdd={name => act({ type: 'add', name })} />}
        <GameOptionChoices
          rules={rules}
          length={length}
          onChooseRules={chosen => act({ type: 'choose-rules', rules: chosen })}
          onChooseLength={chosen => act({ type: 'choose-length', length: chosen })}
        />
        <label className="host-option">
          <span><strong>Host is playing too</strong><small>Keep answers hidden until you reveal them.</small></span>
          <input
            className="switch"
            type="checkbox"
            role="switch"
            checked={isHostPlaying}
            onChange={event => act({ type: 'host-playing', isHostPlaying: event.target.checked })}
          />
        </label>
        <ReadingTimeOption
          isHostPlaying={isHostPlaying}
          hasReadingTime={hasReadingTime}
          note={`The buzzers open ${READING_SECONDS} seconds after a clue opens.`}
          onChoose={chosen => act({ type: 'reading-time', hasReadingTime: chosen })}
        />
        {(renameProblem || problem) && <p className="problem" role="alert">{renameProblem || problem}</p>}
        <button type="button" className="primary start" onClick={start}>Start game</button>
      </section>
    </main>
  )
}
