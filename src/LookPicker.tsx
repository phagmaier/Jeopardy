import { type ReactNode, useRef } from 'react'
import { type Avatar, type Look, type LookColor, freeChoices } from './game/looks.ts'
import { PlayerFace } from './PlayerFace.tsx'
import { sentenceCase } from './sentenceCase.ts'

type Props = {
  name: string
  look: Look
  others: Look[]
  onChooseAvatar: (avatar: Avatar) => void
  onChooseColor: (color: LookColor) => void
}

export function LookPicker({ name, look, others, onChooseAvatar, onChooseColor }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { avatars, colors } = freeChoices(others)
  const title = `${name}’s look`
  return (
    <>
      <button type="button" className="look-button" aria-label={`Change ${title}`} title="Change this look" onClick={() => dialog.current?.showModal()}>
        <PlayerFace look={look} />
        <svg className="look-pencil" aria-hidden="true" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <circle cx="10" cy="10" r="9" fill="white" />
          <path d="m6 14 .6-2.9L12 5.7l2.3 2.3-5.4 5.4Z" fill="#ffcf3e" />
        </svg>
      </button>
      <dialog className="panel look-dialog" ref={dialog} aria-label={title}>
        <h2>{title}</h2>
        <LookChoices label="Face">
          {avatars.map(avatar => (
            <LookChoice key={avatar} label={sentenceCase(avatar)} look={{ ...look, avatar }} isChosen={avatar === look.avatar} onChoose={() => onChooseAvatar(avatar)} />
          ))}
        </LookChoices>
        <LookChoices label="Color">
          {colors.map(color => (
            <LookChoice key={color} label={sentenceCase(color)} look={{ ...look, color }} isChosen={color === look.color} onChoose={() => onChooseColor(color)} />
          ))}
        </LookChoices>
        <p>Looks other names have aren’t shown.</p>
        <button type="button" className="primary" onClick={() => dialog.current?.close()}>Done</button>
      </dialog>
    </>
  )
}

function LookChoices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <h3 aria-hidden="true">{label}</h3>
      <div className="look-choices">{children}</div>
    </div>
  )
}

function LookChoice({ label, look, isChosen, onChoose }: { label: string; look: Look; isChosen: boolean; onChoose: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={isChosen} onClick={onChoose}>
      <PlayerFace look={look} />
    </button>
  )
}
