import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import type { GenerationKind, GenerationSettings } from "@/lib/generation"

/** One generation someone asked for, from request to stored file. */
export const generations = pgTable(
  "generations",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Clerk user id of whoever started it. */
    userId: text().notNull(),
    /**
     * Clerk organization it belongs to and was charged to. Null only on rows
     * from before organizations, which stay visible to their user.
     */
    orgId: text(),
    kind: text().$type<GenerationKind>().notNull().default("video"),
    /** AI Gateway model id. */
    model: text(),
    /** The Trigger.dev run doing the work. */
    runId: text(),
    prompt: text().notNull(),
    /** The prompt actually sent to the model, after presets and Enhance. */
    finalPrompt: text(),
    /** Everything the user chose. Null only on rows written by older code. */
    settings: jsonb().$type<GenerationSettings>(),
    /** Credits charged for it, and what it cost us in millionths of a USD. */
    credits: integer().notNull().default(0),
    costMicros: integer().notNull().default(0),
    status: text()
      .$type<"pending" | "completed" | "error">()
      .notNull()
      .default("pending"),
    /** Where the finished file lives in the bucket, and its media type. */
    storageKey: text(),
    contentType: text(),
    error: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp({ withTimezone: true }),

    /**
     * Superseded by `settings`. Kept, nullable, so the previous release keeps
     * working against this schema; drop them once it is gone.
     */
    duration: integer(),
    aspectRatio: text(),
    resolution: text(),
    audio: boolean(),
  },
  (table) => [
    index("generations_user_created_idx").on(table.userId, table.createdAt),
    index("generations_org_kind_created_idx").on(
      table.orgId,
      table.kind,
      table.createdAt
    ),
  ]
)

export type GenerationRow = typeof generations.$inferSelect

/**
 * Every change to an organization's credits: plan grants add, generations
 * subtract, failed generations are refunded. Rows are never updated.
 */
export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: uuid().primaryKey().defaultRandom(),
    orgId: text().notNull(),
    /** Who caused it; null for grants made by billing. */
    userId: text(),
    /** Credits added (positive) or spent (negative). */
    delta: integer().notNull(),
    reason: text().$type<"grant" | "charge" | "refund">().notNull(),
    /** Makes each grant, charge and refund apply at most once. */
    key: text().notNull().unique(),
    description: text().notNull(),
    generationId: uuid(),
    /** For charges: what the generation costs us, in millionths of a USD. */
    costMicros: integer(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("credit_ledger_org_created_idx").on(table.orgId, table.createdAt)]
)

export type LedgerRow = typeof creditLedger.$inferSelect

/**
 * The running total of each organization's ledger, kept in step with it in the
 * same transaction so a charge can check and take credits atomically.
 */
export const creditBalances = pgTable("credit_balances", {
  orgId: text().primaryKey(),
  balance: integer().notNull().default(0),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
})
