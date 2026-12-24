import { useRef } from 'react'
import { clueAt } from '../clues/placeholderBoard.ts'
import { type OpenClue, type Step, clueValue } from '../game/game.ts'
import { money } from '../game/money.ts'
import { LockInControls } from './LockInControls.tsx'
import { MarkControls } from './MarkControls.tsx'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = { players: string[]; open: OpenClue; step: number; onStep: (step: Step) => void }

export function OpenClueControls({ players, open, step, onStep }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  useFocusWhenLost(open.answerShown ? nextButton : heading, step)

  const { title, text, answer } = clueAt(open)
  const isAnswerHidden = open.isHostPlaying && !open.answerShown
  const Controls = open.isHostPlaying ? LockInControls : MarkControls

  return (
    <div className="host-clue">
      <section>
        <h1 ref={heading} tabIndex={-1}>
          {title}, {money(clueValue(open.row))}
        </h1>
        <p className="host-clue-text">{text}</p>
        <p>
          Answer: {isAnswerHidden ? 'hidden while you play' : <strong>{answer}</strong>}
        </p>
        <p>{open.answerShown ? 'The board shows the answer.' : 'The board doesn’t show the answer yet.'}</p>
      </section>
      <section>
        <Controls players={players} open={open} nextButton={nextButton} onStep={onStep} />
      </section>
    </div>
  )
}
