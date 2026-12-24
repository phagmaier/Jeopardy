import { type KeyboardEvent, useState } from 'react'
import { MAX_NAME_LENGTH } from '../../src/game/setup.ts'

export function NameField({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)

  const finish = () => {
    if (draft !== null && draft.trim() !== name) onRename(draft)
    setDraft(null)
  }

  const finishOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') finish()
    if (event.key === 'Escape') setDraft(null)
  }

  return (
    <input
      type="text"
      aria-label={`Rename ${name}`}
      maxLength={MAX_NAME_LENGTH}
      autoComplete="off"
      value={draft ?? name}
      onChange={event => setDraft(event.target.value)}
      onKeyDown={finishOnEnter}
      onBlur={finish}
    />
  )
}
