import type { AnswerView } from '../game/view.ts'

export function AnswerDetails({ answer: { text, notes } }: { answer: AnswerView }) {
  return (
    <>
      <strong>{text}</strong>
      {notes && notes.accept.length > 0 && <span className="accepted">Also accept: {notes.accept.join(', ')}</span>}
      {notes && <a href={notes.source} target="_blank" rel="noreferrer">Source, checked {notes.checked}</a>}
    </>
  )
}
