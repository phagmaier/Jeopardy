import { newCode, parseCode } from '../room/code.ts'
import { isDeviceKey } from '../room/messages.ts'

export { Room } from './Room.ts'

const bankNumbers = import.meta.glob<number>('../../bank/*/game.json', { eager: true, import: 'number' })
const gameNumbers = Object.values(bankNumbers).sort((one, other) => one - other)

type Rooms = Cloudflare.Exports['Room']

const refuse = (status: number, problem: string) => Response.json({ problem }, { status })

const digest = (text: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))

const isSameText = async (one: string, other: string) =>
  crypto.subtle.timingSafeEqual(await digest(one), await digest(other))

async function createRoom(request: Request, hostPassword: string | undefined, rooms: Rooms): Promise<Response> {
  if (!hostPassword) return refuse(500, 'This site has no host password yet, so nobody can host.')
  const body: unknown = await request.json().catch(() => null)
  const { password, gameNumber, key }: Record<string, unknown> = { ...(body as object | null) }
  if (typeof password !== 'string' || !(await isSameText(password, hostPassword))) {
    return refuse(403, 'That isn’t the host password.')
  }
  if (typeof gameNumber !== 'number' || !gameNumbers.includes(gameNumber)) return refuse(400, 'Choose a game.')
  if (!isDeviceKey(key)) return refuse(400, 'This browser sent an unreadable request. Reload the page.')

  let code: string
  do code = newCode()
  while (!(await rooms.getByName(code).create(key, gameNumber)))
  return Response.json({ code }, { status: 201 })
}

export default {
  async fetch(request, env, { exports: { Room: rooms } }) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/games') return Response.json(gameNumbers)
    if (pathname === '/api/rooms' && request.method === 'POST') return createRoom(request, env.HOST_PASSWORD, rooms)
    const code = parseCode(/^\/api\/rooms\/(\w+)\/connect$/.exec(pathname)?.[1] ?? '')
    if (code && request.headers.get('Upgrade') === 'websocket') return rooms.getByName(code).fetch(request)
    return new Response(null, { status: 404 })
  },
} satisfies ExportedHandler<Cloudflare.Env>
