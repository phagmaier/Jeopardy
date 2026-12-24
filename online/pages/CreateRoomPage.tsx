import { type SubmitEventHandler, useEffect, useRef, useState } from 'react'
import { useFocusWhenLost } from '../../src/host/useFocusWhenLost.ts'
import artwork from '../../src/spotlight.svg'
import { savedDeviceKey } from '../device.ts'
import { Page } from './Page.tsx'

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
  const [gameNumbers, setGameNumbers] = useState<number[]>([])
  const [problem, setProblem] = useState<string | null>(null)
  const [isCreating, setCreating] = useState(false)
  const [refusals, setRefusals] = useState(0)
  useFocusWhenLost(passwordField, refusals)

  useEffect(() => {
    fetch('/api/games')
      .then(response => response.json() as Promise<number[]>)
      .then(setGameNumbers, () => setProblem(NO_GAMES))
  }, [])

  const createRoom: SubmitEventHandler<HTMLFormElement> = async event => {
    event.preventDefault()
    const entries = new FormData(event.currentTarget)
    setCreating(true)
    setProblem(null)
    const answer = await requestRoom(String(entries.get('password')), Number(entries.get('game')))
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
                <select name="game">
                  {gameNumbers.map(number => <option key={number} value={number}>{number}</option>)}
                </select>
              </label>
              {problem && <p className="problem" role="alert">{problem}</p>}
              <button className="primary start" type="submit" disabled={gameNumbers.length === 0}>
                {isCreating ? 'Getting a code…' : 'Get a code'}
              </button>
            </fieldset>
          </form>
        </section>
      </main>
    </Page>
  )
}
