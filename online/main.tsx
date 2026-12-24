import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createHostControls } from './hostControls.ts'
import { CreateRoomPage } from './pages/CreateRoomPage.tsx'
import { JoinPage } from './pages/JoinPage.tsx'
import { RoomPage } from './pages/RoomPage.tsx'
import { TakeOverPage } from './pages/TakeOverPage.tsx'
import { parseCode } from './room/code.ts'
import { createRoomConnection } from './roomConnection.ts'
import '../src/index.css'
import './online.css'

const [path = '', screen] = location.pathname.split('/').filter(part => part !== '')
const code = parseCode(path)
const isBoard = screen === 'board'

const page = () => {
  if (path === 'host') return <CreateRoomPage />
  if (code && screen === 'host') return <TakeOverPage code={code} />
  if (code) {
    const connection = createRoomConnection(code, isBoard)
    return <RoomPage code={code} connection={connection} controls={createHostControls(connection)} />
  }
  return <JoinPage />
}

if (code && isBoard) document.title = 'Trivia night: board'
createRoot(document.getElementById('root')!).render(<StrictMode>{page()}</StrictMode>)
