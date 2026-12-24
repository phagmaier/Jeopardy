import { useEffect, useState } from 'react'
import { createDoubleClickGuard } from '../../src/windows/doubleClickGuard.ts'

type Props = { name: string; othersWaiting: number; onAnswer: (answer: 'admit' | 'refuse') => void }

export function DeviceRequest({ name, othersWaiting, onAnswer }: Props) {
  const [{ noteChange, isSecondClick }] = useState(createDoubleClickGuard)
  useEffect(noteChange, [noteChange])
  const answer = (choice: 'admit' | 'refuse') => {
    if (!isSecondClick()) onAnswer(choice)
  }

  return (
    <div className="online-request" role="status">
      <span>Another device wants to play as {name}.{othersWaiting > 0 && ` ${othersWaiting} more waiting.`}</span>
      <button type="button" className="primary" onClick={() => answer('admit')}>Let it in</button>
      <button type="button" onClick={() => answer('refuse')}>Refuse</button>
    </div>
  )
}
