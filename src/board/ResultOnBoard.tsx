import { useState } from 'react'
import { Awards } from '../Awards.tsx'
import { Result } from '../Result.tsx'
import type { Final } from '../game/game.ts'
import type { GameView } from '../game/view.ts'
import mascot from '../mascot.svg'
import { Podium } from './Podium.tsx'

type Props = { view: GameView; final: Extract<Final, { phase: 'result' }>; sawItEnd: boolean }

export function ResultOnBoard({ view, final, sawItEnd }: Props) {
  const { players, state, awards } = view
  const [isEntering] = useState(sawItEnd)
  return (
    <section className={isEntering ? 'board-result entering' : 'board-result'}>
      <header>
        <img className="mascot" src={mascot} alt="" />
        <Result final={final} players={players} scores={state.scores} />
      </header>
      <Podium view={view} />
      <Awards awards={awards} players={players} />
    </section>
  )
}
