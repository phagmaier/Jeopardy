import type { Clue } from '../bank/format.ts'

export function AnswerDetails({ clue }: { clue: Clue }) {
  const { answer, accept, source, checked } = clue
  return (
    <>
      <strong>{answer}</strong>
      {accept.length > 0 && <span className="accepted">Also accept: {accept.join(', ')}</span>}
      <a href={source} target="_blank" rel="noreferrer">Source, checked {checked}</a>
    </>
  )
}
