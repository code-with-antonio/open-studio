import {
  experimental_getVideoStatus as getVideoStatus,
  experimental_startVideo as startVideo,
} from "ai"
import { AbortTaskRunError, logger, schemaTask, wait } from "@trigger.dev/sdk"

import {
  buildPrompt,
  completeGeneration,
  failGeneration,
  inputUrl,
  loadGeneration,
} from "@/lib/generation-run"
import type { VideoSettings } from "@/lib/generation"
import { VIDEO_DIMENSIONS } from "@/lib/models"
import { getVideoPreset } from "@/lib/presets"

/** Long enough that the run is suspended (and unbilled) between checks. */
const POLL_INTERVAL_SECONDS = 10
/** Wall-clock limit on one generation, waits included. */
const TIMEOUT_MS = 30 * 60 * 1000

type ProviderVideo =
  | { type: "url"; url: string; mediaType?: string }
  | { type: "base64"; data: string; mediaType: string }

/** Reads the finished video into memory, whichever way the provider sent it. */
async function readVideo(video: ProviderVideo) {
  if (video.type === "base64") {
    return {
      body: Buffer.from(video.data, "base64") as Uint8Array,
      contentType: video.mediaType,
    }
  }

  const response = await fetch(video.url)
  if (!response.ok) {
    throw new Error(`Downloading the video failed with ${response.status}.`)
  }
  return {
    body: new Uint8Array(await response.arrayBuffer()),
    contentType: video.mediaType ?? response.headers.get("content-type") ?? "video/mp4",
  }
}

/** The pixel size for a resolution tier, turned upright for tall ratios. */
function dimensions({ model, resolution, aspectRatio }: VideoSettings) {
  const [width, height] = VIDEO_DIMENSIONS[resolution]
  const [w, h] = aspectRatio.split(":").map(Number)
  // Seedance takes the tier as a landscape size and applies the ratio itself.
  const upright = h > w && !model.startsWith("bytedance/")
  return (upright ? `${height}x${width}` : `${width}x${height}`) as `${number}x${number}`
}

/**
 * Generates one video on AI Gateway: starts the job, then checks on it until
 * the provider reports a result. The provider-hosted URL expires, so the video
 * is copied into the bucket and the `generations` row, which the caller
 * creates and charges for beforehand, records how the run ended. A failed
 * generation gives its credits back.
 */
export const generateVideoTask = schemaTask({
  id: "generate-video",
  schema: (payload: unknown) => {
    const { generationId } = (payload ?? {}) as Record<string, unknown>
    if (typeof generationId !== "string" || !generationId) {
      throw new Error("Invalid video generation request.")
    }
    return { generationId }
  },
  // A retry would start, and bill for, a second generation.
  retry: { maxAttempts: 1 },
  onFailure: async ({ payload, error }) => {
    await failGeneration(
      payload.generationId,
      error instanceof Error ? error.message : "The generation failed."
    )
  },
  run: async ({ generationId }) => {
    const generation = await loadGeneration(generationId, "video")
    // The generation no longer exists.
    if (!generation) return { generationId }

    const settings = generation.settings
    const prompt = await buildPrompt("video", settings.prompt, {
      enhance: settings.enhance,
      instruction: getVideoPreset(settings.preset)?.instruction,
    })

    // Frames are handed over as links: Seedance only accepts URLs.
    const frameImages = [
      settings.startFrame && {
        image: await inputUrl(settings.startFrame),
        frameType: "first_frame" as const,
      },
      settings.endFrame && {
        image: await inputUrl(settings.endFrame),
        frameType: "last_frame" as const,
      },
    ].filter((frame) => !!frame)

    const { operation } = await startVideo({
      model: settings.model,
      prompt,
      duration: settings.duration,
      aspectRatio: settings.aspectRatio as `${number}:${number}`,
      resolution: dimensions(settings),
      generateAudio: settings.audio,
      ...(frameImages.length > 0 && { frameImages }),
    })
    logger.info("Video generation started", { operation, model: settings.model })

    const deadline = Date.now() + TIMEOUT_MS

    while (Date.now() < deadline) {
      await wait.for({ seconds: POLL_INTERVAL_SECONDS })

      let result: Awaited<ReturnType<typeof getVideoStatus>>
      try {
        result = await getVideoStatus(settings.model, { operation })
      } catch (error) {
        // A failed check is retried on the next tick rather than failing the run.
        logger.warn("Video status check failed", { error })
        continue
      }

      if (result.status === "pending") continue

      if (result.status === "error") {
        throw new AbortTaskRunError(result.error)
      }

      // What the gateway says this cost, when it says; credits are priced
      // from the catalog, this is for checking the catalog against the bill.
      logger.info("Video generation finished", {
        gateway: result.providerMetadata?.gateway,
      })

      const video = result.videos[0]
      if (video?.type !== "url" && video?.type !== "base64") {
        throw new AbortTaskRunError(
          "The generation finished without a playable video."
        )
      }

      await completeGeneration(generation, await readVideo(video), prompt)
      return { generationId }
    }

    throw new AbortTaskRunError("The generation timed out.")
  },
})
