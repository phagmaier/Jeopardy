import { type SubmitEventHandler, useState } from 'react'
import { CODE_LENGTH, parseCode } from '../room/code.ts'

export function CodeForm() {
  const [problem, setProblem] = useState<string | null>(null)

  const openRoom: SubmitEventHandler<HTMLFormElement> = event => {
    event.preventDefault()
    const code = parseCode(String(new FormData(event.currentTarget).get('code')))
    if (code) location.assign(`/${code}`)
    else setProblem(`That isn’t a game code. Codes have ${CODE_LENGTH} letters and numbers.`)
  }

  return (
    <form className="online-form" onSubmit={openRoom} onChange={() => setProblem(null)}>
      <label>
        Game code
        <input className="code-input" name="code" type="text" autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} />
      </label>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <button className="primary start" type="submit">Next</button>
    </form>
  )
}
