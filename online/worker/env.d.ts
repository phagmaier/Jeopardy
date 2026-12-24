declare namespace Cloudflare {
  interface Env {
    HOST_PASSWORD?: string
  }

  interface GlobalProps {
    mainModule: typeof import('./index.ts')
    durableNamespaces: 'Room'
  }
}
