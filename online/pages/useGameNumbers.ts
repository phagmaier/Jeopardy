import { useEffect, useState } from 'react'

export function useGameNumbers() {
  const [gameNumbers, setGameNumbers] = useState<number[]>([])
  const [hasFailed, setFailed] = useState(false)

  useEffect(() => {
    fetch('/api/games')
      .then(response => response.json() as Promise<number[]>)
      .then(setGameNumbers, () => setFailed(true))
  }, [])

  return { gameNumbers, hasFailed }
}
