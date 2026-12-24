import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CreateRoomPage } from './pages/CreateRoomPage.tsx'
import { JoinPage } from './pages/JoinPage.tsx'
import { RoomPage } from './pages/RoomPage.tsx'
import { parseCode } from './room/code.ts'
import { createRoomConnection } from './roomConnection.ts'
import '../src/index.css'
import './online.css'

const path = location.pathname.replaceAll('/', '')
const code = parseCode(path)

const page = () => {
  if (path === 'host') return <CreateRoomPage />
  if (code) return <RoomPage code={code} connection={createRoomConnection(code)} />
  return <JoinPage />
}

createRoot(document.getElementById('root')!).render(<StrictMode>{page()}</StrictMode>)
