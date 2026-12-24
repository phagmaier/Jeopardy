import { HostPasswordForm } from './HostPasswordForm.tsx'
import { Page } from './Page.tsx'

export function TakeOverPage({ code }: { code: string }) {
  return (
    <Page>
      <main className="online-screen">
        <section className="panel setup">
          <h1>Take over as host</h1>
          <p>Use this if the host’s device has stopped working. Game {code} carries on from the same place, and this device runs it.</p>
          <HostPasswordForm path={`/api/rooms/${code}/host`} submitLabel="Take over" busyLabel="Taking over…" />
          <p className="online-aside"><a href={`/${code}`}>Back to the game</a></p>
        </section>
      </main>
    </Page>
  )
}
