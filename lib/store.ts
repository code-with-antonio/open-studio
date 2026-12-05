"use client"

import { useSyncExternalStore } from "react"

/** A minimal external store: one value, read with a hook, set from anywhere. */
export function createStore<T>(initial: T) {
  let value = initial
  const listeners = new Set<() => void>()

  return {
    get: () => value,
    set(next: T | ((current: T) => T)) {
      value =
        typeof next === "function" ? (next as (current: T) => T)(value) : next
      listeners.forEach((listener) => listener())
    },
    use: () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
        () => value,
        () => initial
      ),
  }
}
