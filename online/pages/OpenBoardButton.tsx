import { useState } from 'react'

export function OpenBoardButton({ code }: { code: string }) {
  const [isBlocked, setBlocked] = useState(false)
  const openBoard = () => {
    const board = window.open(`/${code}/board`, 'trivia-night-board', 'popup,width=1280,height=720')
    setBlocked(!board)
    board?.focus()
  }
  return <button type="button" onClick={openBoard}>{isBlocked ? 'Blocked. Allow pop-ups, then try again' : 'Open board window'}</button>
}
