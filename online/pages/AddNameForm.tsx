import { type SubmitEventHandler, useState } from 'react'
import { MAX_NAME_LENGTH } from '../../src/game/setup.ts'
import { type PlayerView, nameProblem } from '../room/room.ts'

export function AddNameForm({ players, onAdd }: { players: PlayerView[]; onAdd: (name: string) => void }) {
  const [name, setName] = useState('')
  const [wasRefused, setRefused] = useState(false)
  const problem = nameProblem(players, name)

  const add: SubmitEventHandler<HTMLFormElement> = event => {
    event.preventDefault()
    setRefused(problem !== null)
    if (problem) return
    onAdd(name)
    setName('')
  }

  return (
    <form onSubmit={add}>
      <div className="add-name">
        <input
          type="text"
          aria-label="Name to add"
          placeholder="Name without a device"
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          value={name}
          onChange={event => {
            setName(event.target.value)
            setRefused(false)
          }}
        />
        <button type="submit">Add</button>
      </div>
      {wasRefused && problem && <p className="problem" role="alert">{problem}</p>}
    </form>
  )
}
