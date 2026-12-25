import type { GameOptions } from '../game/game.ts'

type Rules = GameOptions['rules']
type Length = GameOptions['length']
type Props = {
  rules: Rules
  length: Length
  onChooseRules: (rules: Rules) => void
  onChooseLength: (length: Length) => void
}

const EXPLANATIONS: Record<Rules, string> = {
  classic: 'A miss costs the clue’s value. 10 seconds a clue. Only scores above $0 play the final.',
  family: 'A miss costs nothing, except a lost bet. 15 seconds a clue. Everyone plays the final.',
}

export function GameOptionChoices({ rules, length, onChooseRules, onChooseLength }: Props) {
  return (
    <div className="game-options">
      <label className="game-choice">
        <strong>Rules</strong>
        <select value={rules} onChange={event => onChooseRules(event.target.value as Rules)}>
          <option value="classic">Classic</option>
          <option value="family">Family</option>
        </select>
      </label>
      <label className="game-choice">
        <strong>Length</strong>
        <select value={length} onChange={event => onChooseLength(event.target.value as Length)}>
          <option value="full">Two boards</option>
          <option value="short">One board</option>
        </select>
      </label>
      <p aria-live="polite">{EXPLANATIONS[rules]}</p>
    </div>
  )
}
