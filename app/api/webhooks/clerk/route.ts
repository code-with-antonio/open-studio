import { verifyWebhook } from "@clerk/nextjs/webhooks"
import type { NextRequest } from "next/server"

import { syncPlanCredits } from "@/lib/plan-credits"

/**
 * Clerk Billing events. Whenever an organization's subscription or one of its
 * payments changes, its plan credits are brought up to date; the grant itself
 * is idempotent per billing period, so repeated and out-of-order deliveries
 * are harmless.
 */
export async function POST(request: NextRequest) {
  let event
  try {
    event = await verifyWebhook(request)
  } catch (error) {
    console.error("Clerk webhook verification failed", error)
    return new Response("Verification failed", { status: 400 })
  }

  if (
    event.type.startsWith("subscription.") ||
    event.type.startsWith("subscriptionItem.") ||
    event.type.startsWith("paymentAttempt.")
  ) {
    const payer = (event.data as { payer?: { organization_id?: string } }).payer
    if (payer?.organization_id) {
      await syncPlanCredits(payer.organization_id, { force: true })
    }
  }

  return new Response("OK")
}
