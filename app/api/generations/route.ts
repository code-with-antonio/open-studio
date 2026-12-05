import { tasks } from "@trigger.dev/sdk"
import { inArray } from "drizzle-orm"

import { InsufficientCreditsError, charge } from "@/lib/credits"
import { getDb, schema } from "@/lib/db"
import {
  GENERATION_KINDS,
  MAX_IMAGE_COUNT,
  estimateCostUsd,
  estimateCredits,
  parseSettings,
  type GenerationKind,
  type GenerationSettings,
} from "@/lib/generation"
import { failGeneration } from "@/lib/generation-run"
import { canUseInput, listJobs, toJobs } from "@/lib/generations"
import { modelName } from "@/lib/models"
import { getViewer } from "@/lib/viewer"

const TASKS: Record<GenerationKind, string> = {
  video: "generate-video",
  image: "generate-image",
  audio: "generate-audio",
}

/** The organization's generations of one kind, newest first. */
export async function GET(request: Request) {
  const { viewer, denied } = await getViewer()
  if (denied) return denied

  const kind = new URL(request.url).searchParams.get("kind") as GenerationKind
  if (!GENERATION_KINDS.includes(kind)) {
    return Response.json({ error: "Unknown kind." }, { status: 400 })
  }

  return Response.json({ jobs: await listJobs(viewer, kind) })
}

/** The bucket keys a generation reads from, which the caller must own. */
function inputKeys(settings: GenerationSettings) {
  if (settings.kind === "video") return [settings.startFrame, settings.endFrame]
  if (settings.kind === "image") return [settings.reference]
  return []
}

/**
 * Charges the organization for one or more generations, records them, hands
 * each to its Trigger.dev task and returns straight away with the jobs to
 * follow. Credits are taken up front and given back if a generation fails.
 */
export async function POST(request: Request) {
  const { viewer, denied } = await getViewer()
  if (denied) return denied

  const body = await request.json().catch(() => null)
  const settings = parseSettings(body?.settings)
  const count = settings?.kind === "image" ? (body?.count ?? 1) : 1

  if (
    !settings ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > MAX_IMAGE_COUNT
  ) {
    return Response.json({ error: "Invalid settings." }, { status: 400 })
  }

  for (const key of inputKeys(settings)) {
    if (key && !(await canUseInput(viewer, key))) {
      return Response.json({ error: "Unknown input image." }, { status: 400 })
    }
  }

  const credits = estimateCredits(settings)
  const costMicros = Math.round(estimateCostUsd(settings) * 1_000_000)
  const db = getDb()

  let created
  try {
    created = await db.transaction(async (tx) => {
      const rows = await tx
        .insert(schema.generations)
        .values(
          Array.from({ length: count }, () => ({
            userId: viewer.userId,
            orgId: viewer.orgId,
            kind: settings.kind,
            model: settings.model,
            prompt: settings.prompt,
            settings,
            credits,
            costMicros,
          }))
        )
        .returning()

      const balance = await charge(
        tx,
        viewer.orgId,
        viewer.userId,
        rows.map((row) => ({
          generationId: row.id,
          credits,
          costMicros,
          description: `${modelName(settings.model)} ${settings.kind}`,
        }))
      )
      return { rows, balance }
    })
  } catch (error) {
    if (error instanceof InsufficientCreditsError) {
      return Response.json(
        { error: error.message, code: "insufficient_credits" },
        { status: 402 }
      )
    }
    console.error("Failed to record generation", error)
    return Response.json(
      { error: "Could not start the generation." },
      { status: 500 }
    )
  }

  // Each generation is its own run, so one failing refunds only itself.
  const rows = await Promise.all(
    created.rows.map(async (row) => {
      try {
        const handle = await tasks.trigger(
          TASKS[settings.kind],
          { generationId: row.id },
          {
            tags: [viewer.orgId, viewer.userId],
            // A backlog expires instead of running, and charging, hours later.
            ttl: "15m",
          }
        )
        return { ...row, runId: handle.id }
      } catch (error) {
        console.error("Failed to start generation", row.id, error)
        await failGeneration(row.id, "The generation could not be started.")
        return {
          ...row,
          status: "error" as const,
          error: "The generation could not be started.",
        }
      }
    })
  )

  const started = rows.filter((row) => row.runId)
  await Promise.all(
    started.map((row) =>
      db
        .update(schema.generations)
        .set({ runId: row.runId })
        .where(inArray(schema.generations.id, [row.id]))
    )
  )

  if (started.length === 0) {
    return Response.json(
      { error: "Could not start the generation. Your credits were returned." },
      { status: 502 }
    )
  }

  return Response.json({ jobs: await toJobs(rows, viewer) })
}
