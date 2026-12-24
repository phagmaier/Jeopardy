import type { ReactNode } from 'react'
import { ignoreHeldEnter } from '../../src/host/ignoreHeldEnter.ts'

export function Page({ header, children }: { header?: ReactNode; children: ReactNode }) {
  return (
    <div className="host" onKeyDown={ignoreHeldEnter}>
      <header className="host-bar">
        <a className="brand" href="/"><img src="/buzzer.svg" alt="" width="40" height="40" /> Trivia night</a>
        {header}
      </header>
      {children}
    </div>
  )
}
