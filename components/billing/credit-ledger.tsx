"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@clerk/nextjs"

import { formatCredits } from "@/lib/billing"
import { cn } from "@/lib/utils"

type Entry = {
  id: string
  delta: number
  reason: "grant" | "charge" | "refund"
  description: string
  createdAt: number
}

type Credits = { balance: number; ledger: Entry[] }

const REASON: Record<Entry["reason"], string> = {
  grant: "Plan",
  charge: "Generation",
  refund: "Refund",
}

/** The active organization's balance and its recent credit activity. */
export function CreditLedger() {
  const { orgId } = useAuth()
  const [credits, setCredits] = useState<Credits | null>(null)

  useEffect(() => {
    if (!orgId) return
    let current = true

    // Reading also collects plan credits that are due, so poll briefly: a
    // subscription bought on this page turns active a moment after checkout.
    const load = () =>
      fetch("/api/credits?ledger")
        .then((response) => (response.ok ? response.json() : null))
        .then((result: Credits | null) => {
          if (current && result) setCredits(result)
        })
        .catch(() => {})

    void load()
    const timer = setInterval(load, 15_000)
    return () => {
      current = false
      clearInterval(timer)
    }
  }, [orgId])

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-6 rounded-xl border bg-card p-5">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[11px]/3.5 font-semibold tracking-[0.06em] text-muted-foreground uppercase">
            Credit balance
          </h2>
          <p className="font-heading text-[40px]/11 font-bold tracking-[-0.02em] tabular-nums">
            {credits ? formatCredits(credits.balance) : "–"}
          </p>
        </div>
        <p className="max-w-sm text-right text-[13px]/4.75 text-muted-foreground">
          One credit is worth one cent. Each generation is charged what the
          model costs plus a service margin, and refunded if it fails.
        </p>
      </div>

      <div className="flex flex-col rounded-xl border bg-card">
        <h2 className="border-b px-5 py-3.5 text-sm font-semibold">Activity</h2>
        {!credits || credits.ledger.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">
            {credits
              ? "No activity yet. Subscribe to a plan to add credits."
              : "Loading…"}
          </p>
        ) : (
          <ul className="flex flex-col">
            {credits.ledger.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center gap-4 border-b px-5 py-3 text-[13px]/4 last:border-b-0"
              >
                <span className="w-22 shrink-0 text-muted-foreground">
                  {REASON[entry.reason]}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {entry.description}
                </span>
                <span className="shrink-0 text-faint">
                  {new Date(entry.createdAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                <span
                  className={cn(
                    "w-20 shrink-0 text-right font-semibold tabular-nums",
                    entry.delta > 0 && "text-primary"
                  )}
                >
                  {entry.delta > 0 ? "+" : "−"}
                  {formatCredits(Math.abs(entry.delta))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
