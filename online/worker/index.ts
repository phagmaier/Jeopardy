import { newCode, parseCode } from '../room/code.ts'
import { isDeviceKey } from '../room/messages.ts'
import { gameNumbers } from './bank.ts'
import { networkOf } from './network.ts'

export { PasswordTries } from './PasswordTries.ts'
export { Room } from './Room.ts'

type Rooms = Cloudflare.Exports['Room']
type PasswordTries = Cloudflare.Exports['PasswordTries']
type HostRequest = { key: string; gameNumber: unknown }

const refuse = (status: number, problem: string) => Response.json({ problem }, { status })

const digest = (text: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))

const isSameText = async (one: string, other: string) =>
  crypto.subtle.timingSafeEqual(await digest(one), await digest(other))

async function readHostRequest(request: Request, env: Cloudflare.Env, passwordTries: PasswordTries): Promise<HostRequest | Response> {
  if (!env.HOST_PASSWORD) return refuse(500, 'This site has no host password yet, so nobody can host.')
  const network = networkOf(request.headers.get('CF-Connecting-IP') ?? '')
  if (!(await passwordTries.getByName(network).allowTry())) return refuse(429, 'Too many tries. Wait a minute, then try again.')
  const body: unknown = await request.json().catch(() => null)
  const { password, gameNumber, key }: Record<string, unknown> = { ...(body as object | null) }
  if (typeof password !== 'string' || !(await isSameText(password, env.HOST_PASSWORD))) {
    return refuse(403, 'That isn’t the host password.')
  }
  if (!isDeviceKey(key)) return refuse(400, 'This browser sent an unreadable request. Reload the page.')
  return { key, gameNumber }
}

async function createRoom({ key, gameNumber }: HostRequest, rooms: Rooms): Promise<Response> {
  if (typeof gameNumber !== 'number' || !gameNumbers.includes(gameNumber)) return refuse(400, 'Choose a game.')
  let code: string
  do code = newCode()
  while (!(await rooms.getByName(code).create(key, gameNumber)))
  return Response.json({ code }, { status: 201 })
}

async function changeHost({ key }: HostRequest, code: string, rooms: Rooms): Promise<Response> {
  const isChanged = await rooms.getByName(code).changeHost(key)
  return isChanged ? Response.json({ code }) : refuse(404, `There’s no game ${code}.`)
}

export default {
  async fetch(request, env, { exports: { Room: rooms, PasswordTries: passwordTries } }) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/games') return Response.json(gameNumbers)
    const [, codeText = '', rest] = /^\/api\/rooms(?:\/(\w+)\/(connect|host|pictures\/.+))?$/.exec(pathname) ?? []
    const code = parseCode(codeText)
    const isHosting = pathname === '/api/rooms' || (code && rest === 'host')
    if (isHosting && request.method === 'POST') {
      const hostRequest = await readHostRequest(request, env, passwordTries)
      if (hostRequest instanceof Response) return hostRequest
      return code ? changeHost(hostRequest, code, rooms) : createRoom(hostRequest, rooms)
    }
    return code && rest !== 'host' ? rooms.getByName(code).fetch(request) : new Response(null, { status: 404 })
  },
} satisfies ExportedHandler<Cloudflare.Env>
