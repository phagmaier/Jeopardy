import { useRef } from 'react'
import { Countdown } from '../Countdown.tsx'
import { clueAt } from '../bank/bank.ts'
import { CLUE_SECONDS, type OpenClue, type Step, canClose, clueValue } from '../game/game.ts'
import { money } from '../game/money.ts'
import { AnswerDetails } from './AnswerDetails.tsx'
import { HostClue } from './HostClue.tsx'
import { LockInControls } from './LockInControls.tsx'
import { MarkButtons } from './MarkButtons.tsx'
import { MarkControls } from './MarkControls.tsx'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = { gameNumber: number; players: string[]; open: OpenClue; step: number; onStep: (step: Step) => void }

export function OpenClueControls({ gameNumber, players, open, step, onStep }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  useFocusWhenLost(open.answerShown ? nextButton : heading, step)

  const { title, clue } = clueAt(gameNumber, open)
  const isAnswerHidden = open.isHostPlaying && !open.answerShown
  const Controls = open.isHostPlaying ? LockInControls : MarkControls
  const player = open.dailyDouble?.player
  const marked = canClose(open)

  return (
    <div className="host-clue">
      <section className="panel prompt">
        <h1 ref={heading} tabIndex={-1}>
          {title} <span>{money(clueValue(open))}</span>
        </h1>
        <HostClue gameNumber={gameNumber} clue={clue} />
        {!open.answerShown && (
          <div className="host-clock">
            {open.endsAt === null ? (
              <button onClick={() => onStep({ type: 'countdown', startedAt: Date.now() })}>
                Start {CLUE_SECONDS}-second countdown
              </button>
            ) : <Countdown endsAt={open.endsAt} />}
          </div>
        )}
        <div className="answer" role="status">
          {isAnswerHidden ? 'Answer hidden while you play' : (
            <>
              {open.answerShown ? 'Answer revealed' : 'Answer · Host only'}
              <AnswerDetails clue={clue} />
            </>
          )}
        </div>
      </section>
      <section className="panel scoring">
        {player === undefined ? (
          <>
            <h2>{isAnswerHidden ? 'Lock in answers in order' : 'Score answers'}</h2>
            <Controls players={players} open={open} nextButton={nextButton} onStep={onStep} />
          </>
        ) : (
          <>
            <h2>Daily Double</h2>
            <div className="host-player locking">
              <span>{players[player]}</span>
              {marked ? (
                <strong>{open.winner === player ? 'Right' : 'Wrong'}</strong>
              ) : !isAnswerHidden && (
                <MarkButtons name={players[player] ?? ''} player={player} open={open} rightButton={nextButton} onStep={onStep} />
              )}
            </div>
            {isAnswerHidden && (
              <button onClick={() => onStep({ type: 'show' })}>Show the answer after {players[player]} answers</button>
            )}
            {marked && (
              <button ref={nextButton} onClick={() => onStep({ type: 'close' })}>Back to the board</button>
            )}
          </>
        )}
      </section>
    </div>
  )
}
