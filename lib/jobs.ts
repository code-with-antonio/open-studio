"use client"

import { useEffect } from "react"
import { useAuth } from "@clerk/nextjs"

import type { GenerationKind, GenerationSettings, Job } from "@/lib/generation"
import { createStore } from "@/lib/store"

export type { Job }

const EMPTY: Job[] = []

const stores: Record<GenerationKind, ReturnType<typeof createStore<Job[]>>> = {
  video: createStore(EMPTY),
  image: createStore(EMPTY),
  audio: createStore(EMPTY),
}

/** Whether each kind's first load has finished, so empty is not shown early. */
const loaded = createStore<Record<GenerationKind, boolean>>({
  video: false,
  image: false,
  audio: false,
})

function setLoaded(kind: GenerationKind, value: boolean) {
  loaded.set((current) =>
    current[kind] === value ? current : { ...current, [kind]: value }
  )
}

/** False while a kind's generations are still being fetched for the first time. */
export function useJobsLoaded(kind: GenerationKind) {
  return loaded.use()[kind]
}

/** Only the latest load of a kind may write, so a slow one cannot undo a newer one. */
const latestLoad: Record<GenerationKind, number> = { video: 0, image: 0, audio: 0 }

/** Reloads the organization's generations of one kind from the server. */
export async function refreshJobs(kind: GenerationKind) {
  const load = ++latestLoad[kind]
  try {
    const response = await fetch(`/api/generations?kind=${kind}`)
    if (!response.ok) return
    const result: { jobs: Job[] } = await response.json()
    if (load === latestLoad[kind]) stores[kind].set(result.jobs)
  } catch {
    // Offline or interrupted; the jobs already shown stay as they are.
  } finally {
    if (load === latestLoad[kind]) setLoaded(kind, true)
  }
}

/** Whose generations each store holds, so a second reader does not reload it. */
const loadedFor: Partial<Record<GenerationKind, string>> = {}

/** The active organization's generations of one kind, newest first. */
export function useJobs(kind: GenerationKind) {
  const { userId, orgId } = useAuth()
  const scope = userId && orgId ? `${userId}:${orgId}` : ""

  // Switching organization switches the library. The feed and the detail
  // view over it both read this, and only the first to mount loads it.
  useEffect(() => {
    if (loadedFor[kind] === scope) return
    loadedFor[kind] = scope
    latestLoad[kind]++
    stores[kind].set(EMPTY)
    setLoaded(kind, !scope)
    if (scope) void refreshJobs(kind)
  }, [kind, scope])

  return stores[kind].use()
}

/** The organization's spendable credits; null until known. */
const credits = createStore<number | null>(null)

export async function refreshCredits() {
  try {
    const response = await fetch("/api/credits")
    if (!response.ok) return
    const result: { balance: number } = await response.json()
    credits.set(result.balance)
  } catch {
    // The last known balance stays.
  }
}

export function useCredits() {
  const { userId, orgId } = useAuth()

  useEffect(() => {
    credits.set(null)
    if (userId && orgId) void refreshCredits()
  }, [userId, orgId])

  return credits.use()
}

export class StartError extends Error {
  constructor(
    message: string,
    /** Set when the organization needs more credits. */
    readonly insufficientCredits = false
  ) {
    super(message)
  }
}

/** Starts generations. Rejects with a readable message if they cannot start. */
export async function startJobs(settings: GenerationSettings, count = 1) {
  const response = await fetch("/api/generations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ settings, count }),
  })
  const result: { jobs?: Job[]; error?: string; code?: string } = await response
    .json()
    .catch(() => ({}))

  if (!response.ok || !result.jobs) {
    throw new StartError(
      result.error ?? "Could not start the generation.",
      result.code === "insufficient_credits"
    )
  }

  const jobs = result.jobs
  latestLoad[settings.kind]++
  stores[settings.kind].set((current) => [...jobs, ...current])
  void refreshCredits()
}

/** A generation ended; reload it and the balance, which a failure refunds. */
export function settleJobs(kind: GenerationKind) {
  void refreshJobs(kind)
  void refreshCredits()
}

/** Deletes a finished or failed generation and its file. */
export async function removeJob(job: Job) {
  latestLoad[job.kind]++
  stores[job.kind].set((current) => current.filter((item) => item.id !== job.id))

  const response = await fetch(`/api/generations/${job.id}`, {
    method: "DELETE",
  }).catch(() => null)
  // Put it back if the server still has it.
  if (!response?.ok) void refreshJobs(job.kind)
}
