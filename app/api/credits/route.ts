import { getBalance, listLedger } from "@/lib/credits"
import { syncPlanCredits } from "@/lib/plan-credits"
import { getViewer } from "@/lib/viewer"

/**
 * The organization's credit balance and, with `?ledger`, its recent ledger
 * entries. Reading it also collects any plan credits that are due.
 */
export async function GET(request: Request) {
  const { viewer, denied } = await getViewer()
  if (denied) return denied

  const wantsLedger = new URL(request.url).searchParams.has("ledger")
  // The billing page asks right after checkout, so it always checks.
  await syncPlanCredits(viewer.orgId, { force: wantsLedger })

  const [balance, ledger] = await Promise.all([
    getBalance(viewer.orgId),
    wantsLedger ? listLedger(viewer.orgId) : undefined,
  ])

  return Response.json({
    balance,
    ledger: ledger?.map((entry) => ({
      id: entry.id,
      delta: entry.delta,
      reason: entry.reason,
      description: entry.description,
      createdAt: entry.createdAt.getTime(),
    })),
  })
}
