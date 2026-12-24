import { useState } from 'react'
import { ONLINE_KEY, loadPlayedGames, suggestedGame } from '../../src/bank/playedGames.ts'
import artwork from '../../src/spotlight.svg'
import { GameChoice } from './GameChoice.tsx'
import { HostPasswordForm } from './HostPasswordForm.tsx'
import { Page } from './Page.tsx'
import { useGameNumbers } from './useGameNumbers.ts'

const NO_GAMES = 'The list of games didn’t load. Check your connection, then reload the page.'

export function CreateRoomPage() {
  const { gameNumbers, hasFailed } = useGameNumbers()
  const [playedGames] = useState(() => loadPlayedGames(ONLINE_KEY))
  const [chosenGame, setChosenGame] = useState<number>()
  const gameNumber = chosenGame ?? suggestedGame(gameNumbers, playedGames)

  return (
    <Page>
      <main className="lobby">
        <img className="artwork" src={artwork} alt="Trivia Night" />
        <section className="panel setup">
          <h1>Host a game</h1>
          <p>You’ll get a code to share with the players.</p>
          <HostPasswordForm
            path="/api/rooms"
            gameNumber={gameNumber}
            isReady={gameNumber !== undefined}
            pageProblem={hasFailed ? NO_GAMES : null}
            submitLabel="Get a code"
            busyLabel="Getting a code…"
          >
            <label>
              Game
              <GameChoice gameNumbers={gameNumbers} playedGames={playedGames} chosen={gameNumber} onChoose={setChosenGame} />
            </label>
          </HostPasswordForm>
        </section>
      </main>
    </Page>
  )
}
