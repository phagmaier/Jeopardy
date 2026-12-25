declare namespace Cloudflare {
  interface Env {
    HOST_PASSWORD?: string
    PASSWORD_GUESSES: RateLimit
    ANSWER_COUNTDOWN_SECONDS: string
    SILENCE_LIMIT_SECONDS: string
    UNUSED_ROOM_SECONDS: string
  }

  interface GlobalProps {
    mainModule: typeof import('./index.ts')
    durableNamespaces: 'Room'
  }
}
