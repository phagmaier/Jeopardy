import type { ReactNode } from 'react'
import type { Clue } from '../bank/format.ts'
import type { Countdown } from '../game/game.ts'
import { CountdownOnBoard } from './CountdownOnBoard.tsx'

type Props = {
  heading: string
  detail?: string | undefined
  clue: Clue
  pictureSource?: string | undefined
  answerShown: boolean
  countdown: Countdown | undefined
  children?: ReactNode
}

export function CluePanel({ heading, detail, clue, pictureSource, answerShown, countdown, children }: Props) {
  return (
    <section className="board-panel board-clue">
      <header>
        <p>{heading}</p>
        <CountdownOnBoard countdown={countdown} />
      </header>
      {detail && <p className="board-detail">{detail}</p>}
      <div className="board-clue-body">
        <h1>{clue.text}</h1>
        {pictureSource && <img src={pictureSource} alt={clue.picture?.description ?? ''} />}
      </div>
      <p className="board-answer">{answerShown && clue.answer}</p>
      {children}
    </section>
  )
}
