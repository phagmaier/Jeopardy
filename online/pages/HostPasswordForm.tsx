import { type ReactNode, type SubmitEventHandler, useRef, useState } from 'react'
import { useFocusWhenLost } from '../../src/host/useFocusWhenLost.ts'
import { requestHosting } from '../requestHosting.ts'

type Props = {
  path: string
  gameNumber?: number
  isReady?: boolean
  pageProblem?: string | null
  submitLabel: string
  busyLabel: string
  children?: ReactNode
}

export function HostPasswordForm({ path, gameNumber, isReady = true, pageProblem, submitLabel, busyLabel, children }: Props) {
  const passwordField = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [isWaiting, setWaiting] = useState(false)
  const [refusals, setRefusals] = useState(0)
  useFocusWhenLost(passwordField, refusals)

  const askToHost: SubmitEventHandler<HTMLFormElement> = async event => {
    event.preventDefault()
    if (!isReady) return
    const password = String(new FormData(event.currentTarget).get('password'))
    setWaiting(true)
    setProblem(null)
    const answer = await requestHosting(path, password, gameNumber)
    if ('code' in answer) return location.replace(`/${answer.code}`)
    setWaiting(false)
    setProblem(answer.problem)
    setRefusals(refusals + 1)
  }

  const shownProblem = problem ?? pageProblem
  return (
    <form className="online-form" onSubmit={askToHost}>
      <fieldset disabled={isWaiting}>
        <label>
          Host password
          <input ref={passwordField} name="password" type="password" autoComplete="current-password" required />
        </label>
        {children}
        {shownProblem && <p className="problem" role="alert">{shownProblem}</p>}
        <button className="primary start" type="submit" disabled={!isReady}>{isWaiting ? busyLabel : submitLabel}</button>
      </fieldset>
    </form>
  )
}
