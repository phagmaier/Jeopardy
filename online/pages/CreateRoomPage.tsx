import { type SubmitEventHandler, useRef, useState } from 'react'
import { ONLINE_KEY, loadPlayedGames, suggestedGame } from '../../src/bank/playedGames.ts'
import { useFocusWhenLost } from '../../src/host/useFocusWhenLost.ts'
import artwork from '../../src/spotlight.svg'
import { savedDeviceKey } from '../device.ts'
import { GameChoice } from './GameChoice.tsx'
import { Page } from './Page.tsx'
import { useGameNumbers } from './useGameNumbers.ts'

const UNREACHABLE = 'The game server can’t be reached. Check your connection and try again.'
const NO_GAMES = 'The list of games didn’t load. Check your connection, then reload the page.'
const NO_STORAGE = 'This browser blocks saved data, which hosting needs. Allow it for this site and try again.'

type Answer = { code: string } | { problem: string }

async function requestRoom(password: string, gameNumber: number): Promise<Answer> {
  const key = savedDeviceKey()
  if (!key) return { problem: NO_STORAGE }
  try {
    const body = JSON.stringify({ password, gameNumber, key })
    const response = await fetch('/api/rooms', { method: 'POST', body })
    return (await response.json()) as Answer
  } catch {
    return { problem: UNREACHABLE }
  }
}

export function CreateRoomPage() {
  const passwordField = useRef<HTMLInputElement>(null)
  const { gameNumbers, hasFailed } = useGameNumbers()
  const [playedGames] = useState(() => loadPlayedGames(ONLINE_KEY))
  const [chosenGame, setChosenGame] = useState<number>()
  const gameNumber = chosenGame ?? suggestedGame(gameNumbers, playedGames)
  const [problem, setProblem] = useState<string | null>(null)
  const [isCreating, setCreating] = useState(false)
  const [refusals, setRefusals] = useState(0)
  useFocusWhenLost(passwordField, refusals)

  const createRoom: SubmitEventHandler<HTMLFormElement> = async event => {
    event.preventDefault()
    if (gameNumber === undefined) return
    const entries = new FormData(event.currentTarget)
    setCreating(true)
    setProblem(null)
    const answer = await requestRoom(String(entries.get('password')), gameNumber)
    if ('code' in answer) return location.replace(`/${answer.code}`)
    setCreating(false)
    setProblem(answer.problem)
    setRefusals(refusals + 1)
  }

  return (
    <Page>
      <main className="lobby">
        <img className="artwork" src={artwork} alt="Trivia Night" />
        <section className="panel setup">
          <h1>Host a game</h1>
          <p>You’ll get a code to share with the players.</p>
          <form className="online-form" onSubmit={createRoom}>
            <fieldset disabled={isCreating}>
              <label>
                Host password
                <input ref={passwordField} name="password" type="password" autoComplete="current-password" required />
              </label>
              <label>
                Game
                <GameChoice gameNumbers={gameNumbers} playedGames={playedGames} chosen={gameNumber} onChoose={setChosenGame} />
              </label>
              {(problem || hasFailed) && <p className="problem" role="alert">{problem ?? NO_GAMES}</p>}
              <button className="primary start" type="submit" disabled={gameNumber === undefined}>
                {isCreating ? 'Getting a code…' : 'Get a code'}
              </button>
            </fieldset>
          </form>
        </section>
      </main>
    </Page>
  )
}
