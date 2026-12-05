"use client"

import Link from "next/link"
import { SparkleIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { formatCredits } from "@/lib/billing"
import { useCredits } from "@/lib/jobs"
import { cn } from "@/lib/utils"

/** The active organization's credit balance, linking to billing. */
export function CreditsPill() {
  const credits = useCredits()

  return (
    <Link
      href="/billing"
      aria-label={
        credits === null ? "Credits" : `${formatCredits(credits)} credits`
      }
      className={cn(
        buttonVariants({ variant: "secondary", size: "lg" }),
        "gap-2 px-3.5 font-semibold tabular-nums"
      )}
    >
      <SparkleIcon
        data-icon="inline-start"
        className="fill-primary text-primary"
      />
      {credits === null ? "–" : formatCredits(credits)}
    </Link>
  )
}
