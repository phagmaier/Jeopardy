import { type ReactNode, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BoardWindow } from './board/BoardWindow.tsx'
import { HostWindow } from './host/HostWindow.tsx'
import { createBoardSession } from './windows/boardSession.ts'
import { createHostSession } from './windows/hostSession.ts'
import './index.css'

const isBoardWindow = new URLSearchParams(location.search).has('board')

const renderWindow = (title: string, content: ReactNode) => {
  document.title = title
  createRoot(document.getElementById('root')!).render(<StrictMode>{content}</StrictMode>)
}

if (isBoardWindow) renderWindow('Trivia night: board', <BoardWindow session={createBoardSession()} />)
else renderWindow('Trivia night: host', <HostWindow session={createHostSession()} />)
