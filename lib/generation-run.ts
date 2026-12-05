import { generateText } from "ai"
import { and, eq } from "drizzle-orm"

import { refund } from "@/lib/credits"
import { getDb, schema } from "@/lib/db"
import type { GenerationKind } from "@/lib/generation"
import { ENHANCE_MODEL } from "@/lib/models"
import { deleteObject, mediaKey, putObject, signUrl } from "@/lib/storage"

/**
 * What the generation tasks share. This runs inside Trigger.dev, so it must
 * not import anything from Next.js or Clerk.
 */

/** Loads the pending generation a task was triggered for. */
export async function loadGeneration<K extends GenerationKind>(
  generationId: string,
  kind: K
) {
  const [row] = await getDb()
    .select()
    .from(schema.generations)
    .where(eq(schema.generations.id, generationId))

  if (!row || row.kind !== kind || row.settings?.kind !== kind || !row.orgId) {
    return null
  }
  return {
    ...row,
    orgId: row.orgId,
    settings: row.settings as Extract<typeof row.settings, { kind: K }>,
  }
}

/** Marks a pending generation failed and gives its credits back, once. */
export async function failGeneration(generationId: string, message: string) {
  const [failed] = await getDb()
    .update(schema.generations)
    .set({ status: "error", error: message, completedAt: new Date() })
    .where(
      and(
        eq(schema.generations.id, generationId),
        eq(schema.generations.status, "pending")
      )
    )
    .returning()

  if (failed) await refund(failed)
}

/**
 * Stores the finished file in the bucket and marks the generation completed.
 * The generation is already paid for by now, so storing tries a few times.
 */
export async function completeGeneration(
  generation: { id: string; orgId: string },
  file: { body: Uint8Array; contentType: string },
  finalPrompt: string
) {
  const storageKey = mediaKey(generation.orgId, generation.id, file.contentType)

  for (let attempt = 1; ; attempt++) {
    try {
      await putObject(storageKey, file.body, file.contentType)
      break
    } catch (error) {
      if (attempt === 3) throw error
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000))
    }
  }

  const updated = await getDb()
    .update(schema.generations)
    .set({
      status: "completed",
      storageKey,
      contentType: file.contentType,
      finalPrompt,
      completedAt: new Date(),
    })
    .where(eq(schema.generations.id, generation.id))
    .returning({ id: schema.generations.id })

  // The generation no longer exists, so nothing should keep its file.
  if (updated.length === 0) await deleteObject(storageKey)
}

/** A link the model provider can fetch an input image from. */
export function inputUrl(key: string) {
  return signUrl(key, { expiresIn: 60 * 60 })
}

/** Reads an input image out of the bucket. */
export async function readInput(key: string) {
  const response = await fetch(await inputUrl(key))
  if (!response.ok) {
    throw new Error(`Reading the input image failed with ${response.status}.`)
  }
  return new Uint8Array(await response.arrayBuffer())
}

const ENHANCE_INSTRUCTIONS: Record<"video" | "image", string> = {
  video:
    "You rewrite prompts for a text-to-video model. Expand the user's idea into one vivid paragraph of at most 90 words covering subject, action, setting, lighting, mood and camera. Keep every detail the user gave, add no new characters, text or dialogue they did not ask for, and keep any bracketed references such as [Image 1] unchanged. Reply with the prompt only.",
  image:
    "You rewrite prompts for a text-to-image model. Expand the user's idea into one vivid paragraph of at most 70 words covering subject, composition, setting, lighting and mood. Keep every detail the user gave and add no text or lettering they did not ask for. Reply with the prompt only.",
}

/**
 * Builds the prompt the model gets: the user's words, rewritten when Enhance
 * is on, followed by the preset's instruction. If the rewrite fails the
 * original prompt is used, so Enhance never costs the user a generation.
 */
export async function buildPrompt(
  kind: "video" | "image",
  prompt: string,
  { enhance, instruction }: { enhance: boolean; instruction?: string }
) {
  let text = prompt

  if (enhance) {
    try {
      const result = await generateText({
        model: ENHANCE_MODEL,
        instructions: ENHANCE_INSTRUCTIONS[kind],
        prompt,
      })
      if (result.text.trim()) text = result.text.trim()
    } catch (error) {
      console.warn("Enhancing the prompt failed; using it as written.", error)
    }
  }

  return instruction ? `${text}\n\n${instruction}` : text
}
