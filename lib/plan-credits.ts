import { clerkClient } from "@clerk/nextjs/server"

import { PLAN_CREDITS } from "@/lib/billing"
import { addCredits } from "@/lib/credits"
import { getDb } from "@/lib/db"

/** When each organization's subscription was last checked, to limit calls. */
const lastSync = new Map<string, number>()
const SYNC_INTERVAL_MS = 60 * 1000

/**
 * Grants the credits the organization's paid plan includes for the current
 * billing period, once per period. Called from the Clerk Billing webhook when
 * a subscription changes, and when the balance is read so a missed or delayed
 * webhook cannot leave a paying organization without its credits.
 */
export async function syncPlanCredits(orgId: string, { force = false } = {}) {
  const now = Date.now()
  if (!force && now - (lastSync.get(orgId) ?? 0) < SYNC_INTERVAL_MS) return
  lastSync.set(orgId, now)

  try {
    const clerk = await clerkClient()
    const subscription =
      await clerk.billing.getOrganizationBillingSubscription(orgId)

    for (const item of subscription.subscriptionItems) {
      const perMonth = item.plan ? PLAN_CREDITS[item.plan.slug] : undefined
      // Only a paid-up plan grants credits: no trials, nothing past due.
      if (!perMonth || item.status !== "active" || item.isFreeTrial) continue

      const months = item.planPeriod === "annual" ? 12 : 1
      await getDb().transaction((tx) =>
        addCredits(tx, {
          orgId,
          credits: perMonth * months,
          reason: "grant",
          key: `grant:${item.id}:${item.periodStart}`,
          description: `${item.plan!.name} plan credits`,
        })
      )
    }
  } catch (error) {
    // An organization that never subscribed has no subscription to read.
    lastSync.delete(orgId)
    console.error("Failed to sync plan credits", orgId, error)
  }
}
