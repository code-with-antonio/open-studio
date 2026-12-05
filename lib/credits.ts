import { desc, eq, sql } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"

type Db = ReturnType<typeof getDb>
/** The database, or a transaction on it. */
type Executor = Pick<Db, "insert" | "update" | "select">

export class InsufficientCreditsError extends Error {
  constructor() {
    super("Your organization does not have enough credits for this.")
  }
}

/** Credits the organization can spend right now. */
export async function getBalance(orgId: string) {
  const [row] = await getDb()
    .select({ balance: schema.creditBalances.balance })
    .from(schema.creditBalances)
    .where(eq(schema.creditBalances.orgId, orgId))
  return row?.balance ?? 0
}

/** The organization's latest ledger entries, newest first. */
export function listLedger(orgId: string, limit = 50) {
  return getDb()
    .select()
    .from(schema.creditLedger)
    .where(eq(schema.creditLedger.orgId, orgId))
    .orderBy(desc(schema.creditLedger.createdAt))
    .limit(limit)
}

/**
 * Adds a ledger entry that puts credits in, at most once per `key`, and moves
 * the balance with it. Returns whether the entry was new.
 */
export async function addCredits(
  db: Executor,
  entry: {
    orgId: string
    credits: number
    reason: "grant" | "refund"
    key: string
    description: string
    userId?: string | null
    generationId?: string
  }
) {
  const inserted = await db
    .insert(schema.creditLedger)
    .values({
      orgId: entry.orgId,
      userId: entry.userId,
      delta: entry.credits,
      reason: entry.reason,
      key: entry.key,
      description: entry.description,
      generationId: entry.generationId,
    })
    .onConflictDoNothing({ target: schema.creditLedger.key })
    .returning({ id: schema.creditLedger.id })
  if (inserted.length === 0) return false

  await db
    .insert(schema.creditBalances)
    .values({ orgId: entry.orgId, balance: entry.credits })
    .onConflictDoUpdate({
      target: schema.creditBalances.orgId,
      set: {
        balance: sql`${schema.creditBalances.balance} + ${entry.credits}`,
        updatedAt: new Date(),
      },
    })
  return true
}

/**
 * Takes credits for generations inside the caller's transaction. The balance
 * is checked and reduced in one statement, so concurrent requests cannot
 * spend the same credits. Throws `InsufficientCreditsError` when short.
 */
export async function charge(
  tx: Executor,
  orgId: string,
  userId: string,
  charges: {
    generationId: string
    credits: number
    costMicros: number
    description: string
  }[]
) {
  const total = charges.reduce((sum, item) => sum + item.credits, 0)

  const [taken] = await tx
    .update(schema.creditBalances)
    .set({
      balance: sql`${schema.creditBalances.balance} - ${total}`,
      updatedAt: new Date(),
    })
    .where(
      sql`${schema.creditBalances.orgId} = ${orgId} and ${schema.creditBalances.balance} >= ${total}`
    )
    .returning({ balance: schema.creditBalances.balance })
  if (!taken) throw new InsufficientCreditsError()

  await tx.insert(schema.creditLedger).values(
    charges.map((item) => ({
      orgId,
      userId,
      delta: -item.credits,
      reason: "charge" as const,
      key: `charge:${item.generationId}`,
      description: item.description,
      generationId: item.generationId,
      costMicros: item.costMicros,
    }))
  )

  return taken.balance
}

/** Gives back what a generation was charged. Safe to call more than once. */
export async function refund(generation: {
  id: string
  orgId: string | null
  userId: string
  credits: number
}) {
  if (!generation.orgId || generation.credits <= 0) return

  const orgId = generation.orgId
  await getDb().transaction((tx) =>
    addCredits(tx, {
      orgId,
      userId: generation.userId,
      credits: generation.credits,
      reason: "refund",
      key: `refund:${generation.id}`,
      description: "Refund for a failed generation",
      generationId: generation.id,
    })
  )
}
