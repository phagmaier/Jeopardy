import type { ReactNode } from 'react'

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="host">
      <header className="host-bar">
        <a className="brand" href="/"><img src="/buzzer.svg" alt="" width="40" height="40" /> Trivia night</a>
      </header>
      {children}
    </div>
  )
}
