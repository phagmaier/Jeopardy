import { type KeyboardEvent, useState } from 'react'
import { MAX_NAME_LENGTH } from '../../src/game/setup.ts'

type Props = { name: string; onRename: (name: string) => boolean; onEdit: () => void }

export function NameField({ name, onRename, onEdit }: Props) {
  const [draft, setDraft] = useState<string | null>(null)

  const edit = (next: string | null) => {
    setDraft(next)
    onEdit()
  }

  const finish = () => {
    if (draft === null) return
    if (draft.trim() === name || onRename(draft)) setDraft(null)
  }

  const finishOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') finish()
    if (event.key === 'Escape') edit(null)
  }

  return (
    <input
      type="text"
      aria-label={`Rename ${name}`}
      maxLength={MAX_NAME_LENGTH}
      autoComplete="off"
      value={draft ?? name}
      onChange={event => edit(event.target.value)}
      onKeyDown={finishOnEnter}
      onBlur={finish}
    />
  )
}
