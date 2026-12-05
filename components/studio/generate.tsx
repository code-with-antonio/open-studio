"use client"

import { useEffect, useEffectEvent, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth, useClerk } from "@clerk/nextjs"
import { SparkleIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatCredits } from "@/lib/billing"
import type { GenerationSettings } from "@/lib/generation"
import { StartError, startJobs } from "@/lib/jobs"
import {
  savePendingGeneration,
  takePendingGeneration,
} from "@/lib/pending-generation"

type Problem = { message: string; insufficientCredits: boolean }

/**
 * Starting generations from a rail. Signed-out visitors sign in first and the
 * generation they asked for starts when they come back; `onResume` lets the
 * rail show those settings again.
 */
export function useGenerate<S extends GenerationSettings>(
  kind: S["kind"],
  onResume: (settings: S, count: number) => void
) {
  const router = useRouter()
  const clerk = useClerk()
  const { isLoaded, isSignedIn } = useAuth()
  const [starting, setStarting] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)

  async function start(settings: GenerationSettings, count: number) {
    setStarting(true)
    setProblem(null)
    try {
      await startJobs(settings, count)
      router.push(`/${kind}/history`)
    } catch (cause) {
      setProblem({
        message:
          cause instanceof Error
            ? cause.message
            : "Could not start the generation.",
        insufficientCredits:
          cause instanceof StartError && cause.insufficientCredits,
      })
    } finally {
      setStarting(false)
    }
  }

  function generate(settings: S, count = 1) {
    if (!isSignedIn) {
      savePendingGeneration({ settings, count })
      const returnTo = window.location.href
      clerk.openSignIn({
        fallbackRedirectUrl: returnTo,
        signUpFallbackRedirectUrl: returnTo,
      })
      return
    }
    void start(settings, count)
  }

  const resume = useEffectEvent(async () => {
    const pending = await takePendingGeneration(kind)
    if (!pending) return
    onResume(pending.settings as S, pending.count)
    void start(pending.settings, pending.count)
  })

  // Fires when sign-in completes, in the dialog or after a redirect back
  // here, and the session has its organization.
  useEffect(
    () =>
      clerk.addListener(({ session, organization }) => {
        if (session && organization) void resume()
      }),
    [clerk]
  )

  return {
    generate,
    starting,
    problem,
    // Until Clerk loads there is no telling whether to sign in or generate.
    ready: isLoaded,
  }
}

/** The big button at the foot of a rail, with what the generation costs. */
export function GenerateButton({
  credits,
  disabled,
  starting,
  problem,
  onClick,
}: {
  credits: number
  disabled?: boolean
  starting: boolean
  problem: Problem | null
  onClick: () => void
}) {
  return (
    <>
      {problem && (
        <p role="alert" className="shrink-0 text-xs/4.5 text-destructive">
          {problem.message}{" "}
          {problem.insufficientCredits && (
            <Link href="/billing" className="font-semibold underline">
              Get credits
            </Link>
          )}
        </p>
      )}
      <Button
        onClick={onClick}
        disabled={disabled || starting}
        className="mb-0.75 h-12 shrink-0 gap-2.5 rounded-[12px] text-[15px] font-semibold shadow-[0_3px_0_var(--color-primary-shadow)]"
      >
        {starting ? "Starting…" : "Generate"}
        <span
          className="flex items-center gap-1"
          aria-label={`${credits} credits`}
        >
          <SparkleIcon data-icon="inline-end" className="fill-current" />
          {formatCredits(credits)}
        </span>
      </Button>
    </>
  )
}
