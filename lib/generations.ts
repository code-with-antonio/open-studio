import { clerkClient } from "@clerk/nextjs/server"
import { auth, runs } from "@trigger.dev/sdk"
import { and, desc, eq, isNotNull, isNull, or } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"
import type { GenerationRow } from "@/lib/db/schema"
import type { GenerationKind, Job } from "@/lib/generation"
import { failGeneration } from "@/lib/generation-run"
import { uploadPrefix } from "@/lib/storage"

/** Who is asking: a signed-in member of the active organization. */
export type Viewer = { userId: string; orgId: string; isAdmin: boolean }

/**
 * The generations a viewer can see: everything their organization made, plus
 * their own from before organizations existed.
 */
export function visibleTo(viewer: Viewer) {
  return or(
    eq(schema.generations.orgId, viewer.orgId),
    and(
      isNull(schema.generations.orgId),
      eq(schema.generations.userId, viewer.userId)
    )
  )
}

/** Members remove their own generations; admins can remove anyone's. */
export function removableBy(viewer: Viewer) {
  return viewer.isAdmin
    ? visibleTo(viewer)
    : and(visibleTo(viewer), eq(schema.generations.userId, viewer.userId))
}

type Author = Job["author"]

async function loadAuthors(userIds: string[]) {
  const authors = new Map<string, Author>()
  if (userIds.length === 0) return authors

  try {
    const clerk = await clerkClient()
    const { data } = await clerk.users.getUserList({ userId: userIds, limit: 100 })
    for (const user of data) {
      authors.set(user.id, {
        name:
          [user.firstName, user.lastName].filter(Boolean).join(" ") ||
          user.username ||
          "Teammate",
        imageUrl: user.imageUrl,
      })
    }
  } catch (error) {
    console.error("Failed to load generation authors", error)
  }
  return authors
}

/** Shapes a row for the browser, with a token to follow it while it runs. */
async function toJob(
  row: GenerationRow,
  viewer: Viewer,
  author: Author | undefined
): Promise<Job> {
  const pending = row.status === "pending" && row.runId

  return {
    id: row.id,
    kind: row.kind,
    settings: row.settings!,
    credits: row.credits,
    createdAt: row.createdAt.getTime(),
    status: row.status,
    error: row.error ?? undefined,
    url:
      row.status === "completed" ? `/api/generations/${row.id}/file` : undefined,
    inputKey:
      row.status === "completed" && row.kind === "image"
        ? (row.storageKey ?? undefined)
        : undefined,
    author: author ?? { name: "Teammate" },
    removable:
      row.status !== "pending" &&
      (viewer.isAdmin || row.userId === viewer.userId),
    runId: pending ? row.runId! : undefined,
    publicAccessToken: pending
      ? await auth.createPublicToken({
          scopes: { read: { runs: [row.runId!] } },
          expirationTime: "1d",
        })
      : undefined,
  }
}

export async function toJobs(rows: GenerationRow[], viewer: Viewer) {
  const authors = await loadAuthors([...new Set(rows.map((row) => row.userId))])
  return Promise.all(
    rows.map((row) => toJob(row, viewer, authors.get(row.userId)))
  )
}

/**
 * The task records how its own run ends, but a run that never starts, such as
 * one that expires in the queue or is cancelled, cannot. This settles a
 * pending row whose run is over without having done so, refunding its credits.
 */
async function reconcile(row: GenerationRow): Promise<GenerationRow> {
  if (row.status !== "pending" || !row.runId) return row

  try {
    const run = await runs.retrieve(row.runId)
    if (!run.isCompleted || run.isSuccess) return row

    await failGeneration(
      row.id,
      run.status === "EXPIRED"
        ? "The generation waited too long to start. Try again."
        : (run.error?.message ?? "The generation did not finish.")
    )

    const [current] = await getDb()
      .select()
      .from(schema.generations)
      .where(eq(schema.generations.id, row.id))
    return current ?? row
  } catch (error) {
    console.error("Failed to reconcile generation", row.id, error)
    return row
  }
}

/** The viewer's organization's generations of one kind, newest first. */
export async function listJobs(viewer: Viewer, kind: GenerationKind) {
  const rows = await getDb()
    .select()
    .from(schema.generations)
    .where(
      and(
        visibleTo(viewer),
        eq(schema.generations.kind, kind),
        // Rows the previous release wrote after the migration have none.
        isNotNull(schema.generations.settings)
      )
    )
    .orderBy(desc(schema.generations.createdAt))
    .limit(100)

  return toJobs(await Promise.all(rows.map(reconcile)), viewer)
}

/**
 * Whether the viewer may use a bucket key as an input image: something their
 * organization uploaded, or the stored result of one of its generations.
 */
export async function canUseInput(viewer: Viewer, key: string) {
  if (key.startsWith(uploadPrefix(viewer.orgId)) && !key.includes("..")) {
    return true
  }

  const [row] = await getDb()
    .select({ id: schema.generations.id })
    .from(schema.generations)
    .where(
      and(
        visibleTo(viewer),
        eq(schema.generations.storageKey, key),
        eq(schema.generations.kind, "image")
      )
    )
    .limit(1)
  return Boolean(row)
}
