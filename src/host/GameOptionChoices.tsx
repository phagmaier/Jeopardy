import type { GameOptions } from '../game/game.ts'

type Rules = GameOptions['rules']
type Props = { rules: Rules; onChooseRules: (rules: Rules) => void }

const EXPLANATIONS: Record<Rules, string> = {
  classic: 'A miss costs the clue’s value. 10 seconds a clue. Only scores above $0 play the final.',
  family: 'A miss costs nothing, except a lost bet. 15 seconds a clue. Everyone plays the final.',
}

export function GameOptionChoices({ rules, onChooseRules }: Props) {
  return (
    <div className="game-options">
      <label className="game-choice">
        <strong>Rules</strong>
        <select value={rules} onChange={event => onChooseRules(event.target.value as Rules)}>
          <option value="classic">Classic</option>
          <option value="family">Family</option>
        </select>
      </label>
      <p aria-live="polite">{EXPLANATIONS[rules]}</p>
    </div>
  )
}
