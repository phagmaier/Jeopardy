import { DurableObject } from 'cloudflare:workers'
import { type TryWindow, countTry } from './tryLimit.ts'

const WINDOW = 'window'

export class PasswordTries extends DurableObject<Cloudflare.Env> {
  async allowTry(): Promise<boolean> {
    const saved = this.ctx.storage.kv.get<TryWindow>(WINDOW)
    const counted = countTry(saved, Date.now())
    if (!counted) return false
    this.ctx.storage.kv.put(WINDOW, counted)
    if (counted.endsAt !== saved?.endsAt) await this.ctx.storage.setAlarm(counted.endsAt)
    return true
  }

  override async alarm() {
    await this.ctx.storage.deleteAll()
  }
}
