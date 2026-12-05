import { parseSettings, type GenerationSettings } from "@/lib/generation"

const STORAGE_KEY = "openstudio:pending-generation"
/** Long enough to sign in or sign up, short enough that a stale one never fires. */
const MAX_AGE_MS = 10 * 60 * 1000

type Pending = { settings: GenerationSettings; count: number }

/**
 * Remembers a generation that a signed-out visitor asked for, so it can start
 * once they have signed in. It lives in localStorage because a social sign-in
 * leaves the page and comes back.
 */
export function savePendingGeneration(pending: Pending) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...pending, savedAt: Date.now() })
    )
  } catch {
    // Without storage the visitor just clicks Generate again after signing in.
  }
}

function readAndForget(kind: GenerationSettings["kind"]): Pending | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return null

    const { settings: raw, count, savedAt } = JSON.parse(stored)
    // Another studio's rail asked for it; leave it for that one.
    if (raw?.kind !== kind) return null
    localStorage.removeItem(STORAGE_KEY)

    if (typeof savedAt !== "number" || Date.now() - savedAt > MAX_AGE_MS) {
      return null
    }
    const settings = parseSettings(raw)
    return settings ? { settings, count: Number.isInteger(count) ? count : 1 } : null
  } catch {
    return null
  }
}

/**
 * Returns the remembered generation of this kind and forgets it, so it can
 * only start once. Returns null when there is none, or it is too old or
 * malformed.
 *
 * Every open tab hears about a sign-in, so the read and the delete happen
 * under a cross-tab lock: only one tab gets the generation.
 */
export async function takePendingGeneration(
  kind: GenerationSettings["kind"]
): Promise<Pending | null> {
  // Web Locks need a secure context; without them this is best effort.
  if (!navigator.locks) return readAndForget(kind)

  try {
    return await navigator.locks.request(STORAGE_KEY, () => readAndForget(kind))
  } catch {
    return null
  }
}
