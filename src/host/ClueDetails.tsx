import { pictureUrl } from '../bank/bank.ts'
import type { Clue } from '../bank/format.ts'

type Props = { clue: Clue; gameNumber: number; isAnswerHidden: boolean; answerShown: boolean }

export function ClueDetails({ clue, gameNumber, isAnswerHidden, answerShown }: Props) {
  return (
    <>
      <p className="host-clue-text">{clue.text}</p>
      {clue.picture && (
        <img
          className="host-picture"
          src={pictureUrl(gameNumber, clue.picture.file)}
          alt={clue.picture.description}
        />
      )}
      <div className="host-answer">
        <span>Answer</span>
        {isAnswerHidden ? <strong>Hidden while you play</strong> : <AnswerDetails clue={clue} />}
      </div>
      <p>{answerShown ? 'The board shows the answer.' : 'The board doesn’t show the answer yet.'}</p>
    </>
  )
}

function AnswerDetails({ clue }: { clue: Clue }) {
  return (
    <>
      <strong>{clue.answer}</strong>
      {clue.accept.length > 0 && <span>Also accept: {clue.accept.join(', ')}</span>}
      <a href={clue.source} target="_blank" rel="noreferrer">
        Source, checked {clue.checked}
      </a>
    </>
  )
}
