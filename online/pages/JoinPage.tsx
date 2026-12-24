import artwork from '../../src/spotlight.svg'
import { CodeForm } from './CodeForm.tsx'
import { Page } from './Page.tsx'

export function JoinPage() {
  return (
    <Page>
      <main className="lobby">
        <img className="artwork" src={artwork} alt="Trivia Night" />
        <section className="panel setup">
          <h1>Join a game</h1>
          <p>The host has the code.</p>
          <CodeForm />
          <p className="online-aside">Running the game yourself? <a href="/host">Host a game</a></p>
        </section>
      </main>
    </Page>
  )
}
