import { useRef } from 'react'
import { AnswerCountdown } from '../AnswerCountdown.tsx'
import { BuzzerStatus } from '../BuzzerStatus.tsx'
import { Countdown } from '../Countdown.tsx'
import { CLUE_SECONDS, type OpenClue, type Move, canClose, clueValue } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { ClueContent } from '../game/view.ts'
import { useSecondsLeft } from '../useSecondsLeft.ts'
import { AnswerDetails } from './AnswerDetails.tsx'
import { HostClue } from './HostClue.tsx'
import { LockInControls } from './LockInControls.tsx'
import { MarkButtons } from './MarkButtons.tsx'
import { MarkControls } from './MarkControls.tsx'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = {
  title: string
  content: ClueContent
  players: string[]
  open: OpenClue
  answerAt: number | null
  step: number
  hasBuzzers: boolean
  onMove: (move: Move) => void
}

export function OpenClueControls({ title, content, players, open, answerAt, step, hasBuzzers, onMove }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const isAnswerComing = answerAt !== null
  const isAnswerVisible = open.answerShown && !isAnswerComing
  useFocusWhenLost(open.answerShown ? nextButton : heading, step, isAnswerComing)

  const secondsToOpen = useSecondsLeft(open.buzzersOpenAt ?? 0)
  const isAnswerHidden = open.isHostPlaying && !isAnswerVisible
  const player = open.dailyDouble?.player
  const marked = canClose(open)

  return (
    <div className="host-clue">
      <section className="panel prompt">
        <h1 ref={heading} tabIndex={-1}>
          {title} <span>{money(clueValue(open))}</span>
        </h1>
        <HostClue content={content} />
        {!open.answerShown && (
          <div className="host-clock">
            {hasBuzzers && open.buzzersOpenAt !== null && (
              <strong role="status"><BuzzerStatus open={open} players={players} /></strong>
            )}
            {open.endsAt !== null && (
              <Countdown endsAt={open.endsAt} from={CLUE_SECONDS} overtime={open.dailyDouble ? undefined : 'Overtime. You decide when to stop'} />
            )}
          </div>
        )}
        {isAnswerComing && <div className="host-clock"><AnswerCountdown answerAt={answerAt} /></div>}
        <div className="answer" role="status">
          {content.answer ? (
            <>
              {isAnswerVisible ? 'Answer revealed' : 'Answer · Host only'}
              <AnswerDetails answer={content.answer} />
            </>
          ) : 'Answer hidden while you play'}
        </div>
      </section>
      <section className="panel scoring">
        {player === undefined ? (
          <>
            <h2>{open.isHostPlaying && !open.answerShown ? 'Lock in answers in order' : 'Score answers'}</h2>
            {open.isHostPlaying ? (
              <LockInControls
                players={players}
                open={open}
                hasBuzzers={hasBuzzers}
                isWaitingForBuzzers={hasBuzzers && (open.buzzersOpenAt === null || secondsToOpen > 0)}
                isAnswerComing={isAnswerComing}
                nextButton={nextButton}
                onMove={onMove}
              />
            ) : <MarkControls players={players} open={open} isAnswerComing={isAnswerComing} nextButton={nextButton} onMove={onMove} />}
          </>
        ) : (
          <>
            <h2>Daily Double</h2>
            <div className="host-player locking">
              <span>{players[player]}</span>
              {marked ? (
                <strong>{open.winner === player ? 'Right' : 'Wrong'}</strong>
              ) : !isAnswerHidden && (
                <MarkButtons name={players[player] ?? ''} player={player} open={open} rightButton={nextButton} onMove={onMove} />
              )}
            </div>
            {isAnswerHidden && (
              <button disabled={isAnswerComing} onClick={() => onMove({ type: 'show' })}>Show the answer after {players[player]} answers</button>
            )}
            {marked && (
              <button ref={nextButton} disabled={isAnswerComing} onClick={() => onMove({ type: 'close' })}>Back to the board</button>
            )}
          </>
        )}
      </section>
    </div>
  )
}
