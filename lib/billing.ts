/**
 * How money becomes credits. Organizations buy credits through a Clerk Billing
 * plan; every generation is charged what it costs us plus a margin.
 */

/** One credit is one US cent of retail value. */
export const CREDITS_PER_USD = 100

/** Markup over what the model provider charges us. */
export const MARGIN = 0.4

/** Credits each Clerk Billing plan (by slug) adds per month of subscription. */
export const PLAN_CREDITS: Record<string, number> = {
  studio: 5_000,
  scale: 22_000,
}

/** What a generation that costs us `usd` is charged, in whole credits. */
export function creditsForCost(usd: number) {
  return Math.max(1, Math.ceil(usd * (1 + MARGIN) * CREDITS_PER_USD - 1e-9))
}

export function formatCredits(credits: number) {
  return credits.toLocaleString("en-US")
}
