import { generateImage } from "ai"
import { AbortTaskRunError, logger, schemaTask } from "@trigger.dev/sdk"

import {
  buildPrompt,
  completeGeneration,
  failGeneration,
  loadGeneration,
  readInput,
} from "@/lib/generation-run"
import { getImageStyle } from "@/lib/presets"

/**
 * Generates one image on AI Gateway and stores it in the bucket. The caller
 * creates and charges for the `generations` row beforehand; a failed
 * generation gives its credits back.
 */
export const generateImageTask = schemaTask({
  id: "generate-image",
  schema: (payload: unknown) => {
    const { generationId } = (payload ?? {}) as Record<string, unknown>
    if (typeof generationId !== "string" || !generationId) {
      throw new Error("Invalid image generation request.")
    }
    return { generationId }
  },
  // A retry would generate, and bill for, a second image.
  retry: { maxAttempts: 1 },
  onFailure: async ({ payload, error }) => {
    await failGeneration(
      payload.generationId,
      error instanceof Error ? error.message : "The generation failed."
    )
  },
  run: async ({ generationId }) => {
    const generation = await loadGeneration(generationId, "image")
    // The generation no longer exists.
    if (!generation) return { generationId }

    const settings = generation.settings
    const text = await buildPrompt("image", settings.prompt, {
      enhance: settings.enhance,
      instruction: getImageStyle(settings.style)?.instruction,
    })

    const result = await generateImage({
      model: settings.model,
      prompt: settings.reference
        ? { images: [await readInput(settings.reference)], text }
        : text,
      aspectRatio: settings.aspectRatio as `${number}:${number}`,
      // The gateway's own retries would not double bill; ours might.
      maxRetries: 1,
    })
    if (result.warnings.length > 0) {
      logger.warn("Image generation warnings", { warnings: result.warnings })
    }

    const image = result.image
    if (!image) {
      throw new AbortTaskRunError("The generation finished without an image.")
    }

    await completeGeneration(
      generation,
      { body: image.uint8Array, contentType: image.mediaType },
      text
    )
    return { generationId }
  },
})
