import { Suspense } from "react"
import type { Metadata } from "next"
import { PricingTable, Show, SignInButton } from "@clerk/nextjs"

import { CreditLedger } from "@/components/billing/credit-ledger"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Billing" }

export default function BillingPage() {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto px-4 pt-6 pb-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <div className="flex flex-col gap-2.5">
          <h1 className="font-heading text-[32px]/9 font-bold tracking-[-0.02em] uppercase">
            Plans and credits
          </h1>
          <p className="max-w-2xl text-sm/5 text-muted-foreground">
            Plans belong to your organization. Each month a paid plan adds
            credits that everyone on the team spends on video, image and audio
            generations.
          </p>
        </div>

        {/* Auth state is read from the request, so it streams in. */}
        <Suspense>
          <Show when="signed-out">
            <div className="flex flex-col items-start gap-3 rounded-xl border bg-card p-5">
              <p className="text-sm text-muted-foreground">
                Sign in to see your organization&apos;s plan and credits.
              </p>
              <SignInButton>
                <Button size="lg" className="px-3.5 font-semibold">
                  Sign in
                </Button>
              </SignInButton>
            </div>
          </Show>
          <Show when="signed-in">
            <CreditLedger />
            <section className="flex flex-col gap-4">
              <h2 className="font-heading text-xl/6 font-bold tracking-[-0.01em] uppercase">
                Plans
              </h2>
              <PricingTable for="organization" />
            </section>
          </Show>
        </Suspense>
      </div>
    </div>
  )
}
