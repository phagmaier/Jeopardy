import { useState } from 'react'
import { Awards } from '../Awards.tsx'
import { Result } from '../Result.tsx'
import type { Final } from '../game/game.ts'
import type { GameView } from '../game/view.ts'
import mascot from '../mascot.svg'
import { Podium } from './Podium.tsx'

type Props = { view: GameView; final: Extract<Final, { phase: 'result' }>; sawItEnd: boolean }

export function ResultOnBoard({ view: { players, state, awards }, final, sawItEnd }: Props) {
  const [isEntering] = useState(sawItEnd)
  return (
    <section className={isEntering ? 'board-result entering' : 'board-result'}>
      <header>
        <img className="mascot" src={mascot} alt="" />
        <Result final={final} players={players} scores={state.scores} />
      </header>
      <Podium players={players} scores={state.scores} />
      <Awards awards={awards} players={players} />
    </section>
  )
}
