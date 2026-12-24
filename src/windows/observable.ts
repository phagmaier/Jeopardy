import { useSyncExternalStore } from 'react'

export type Observable<Value> = {
  get: () => Value
  subscribe: (listener: () => void) => () => void
}

export function createObservable<Value>(initial: Value) {
  let current = initial
  const listeners = new Set<() => void>()
  return {
    get: () => current,
    set(next: Value) {
      current = next
      listeners.forEach(listener => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export const useObservable = <Value,>({ get, subscribe }: Observable<Value>) =>
  useSyncExternalStore(subscribe, get)
