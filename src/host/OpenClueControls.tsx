import { useRef } from 'react'
import type { Clue } from '../bank/format.ts'
import { CLUE_COUNTDOWN_SECONDS, type Game, type OpenClue, type Step } from '../game/game.ts'
import { money } from '../game/money.ts'
import { ClueDetails } from './ClueDetails.tsx'
import { CountdownControl } from './CountdownControl.tsx'
import { LockInControls } from './LockInControls.tsx'
import { MarkControls } from './MarkControls.tsx'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = {
  title: string
  clue: Clue
  game: Game
  open: OpenClue
  stake: number
  onStep: (step: Step) => void
  onCountDown: () => void
}

export function OpenClueControls({ title, clue, game, open, stake, onStep, onCountDown }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  useFocusWhenLost(open.answerShown ? nextButton : heading, game.steps.length)
  const Controls = open.isHostPlaying ? LockInControls : MarkControls

  return (
    <div className="host-clue">
      <section>
        <h1 ref={heading} tabIndex={-1}>
          {title}, {open.bettor !== null && 'Daily Double for '}
          {money(stake)}
        </h1>
        <ClueDetails
          clue={clue}
          gameNumber={game.gameNumber}
          isAnswerHidden={open.isHostPlaying && !open.answerShown}
          answerShown={open.answerShown}
        />
      </section>
      <section>
        <Controls players={game.players} open={open} stake={stake} nextButton={nextButton} onStep={onStep} />
        {!open.answerShown && (
          <CountdownControl countdown={game.countdown} seconds={CLUE_COUNTDOWN_SECONDS} onStart={onCountDown} />
        )}
      </section>
    </div>
  )
}
