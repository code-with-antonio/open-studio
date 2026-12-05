import { generateSpeech } from "ai"
import { AbortTaskRunError, schemaTask } from "@trigger.dev/sdk"

import {
  completeGeneration,
  failGeneration,
  loadGeneration,
} from "@/lib/generation-run"
import type { AudioSettings } from "@/lib/generation"

/**
 * Speech, music and sound effects all go through the gateway's speech
 * endpoint; music and effects take their length and switches as ElevenLabs
 * provider options instead of a voice.
 */
function request(settings: AudioSettings) {
  if (settings.mode === "speech") {
    return { voice: settings.voice }
  }
  if (settings.mode === "music") {
    return {
      providerOptions: {
        elevenlabs: {
          musicLengthMs: (settings.duration ?? 30) * 1000,
          forceInstrumental: settings.instrumental ?? true,
        },
      },
    }
  }
  return {
    providerOptions: {
      elevenlabs: {
        durationSeconds: settings.duration ?? 5,
        loop: settings.loop ?? false,
      },
    },
  }
}

/**
 * Generates one audio clip on AI Gateway and stores it in the bucket. The
 * caller creates and charges for the `generations` row beforehand; a failed
 * generation gives its credits back.
 */
export const generateAudioTask = schemaTask({
  id: "generate-audio",
  schema: (payload: unknown) => {
    const { generationId } = (payload ?? {}) as Record<string, unknown>
    if (typeof generationId !== "string" || !generationId) {
      throw new Error("Invalid audio generation request.")
    }
    return { generationId }
  },
  // A retry would generate, and bill for, a second clip.
  retry: { maxAttempts: 1 },
  onFailure: async ({ payload, error }) => {
    await failGeneration(
      payload.generationId,
      error instanceof Error ? error.message : "The generation failed."
    )
  },
  run: async ({ generationId }) => {
    const generation = await loadGeneration(generationId, "audio")
    // The generation no longer exists.
    if (!generation) return { generationId }

    const settings = generation.settings
    const { audio } = await generateSpeech({
      model: settings.model,
      text: settings.prompt,
      outputFormat: "mp3",
      maxRetries: 1,
      ...request(settings),
    })

    if (audio.uint8Array.length === 0) {
      throw new AbortTaskRunError("The generation finished without audio.")
    }

    await completeGeneration(
      generation,
      { body: audio.uint8Array, contentType: audio.mediaType || "audio/mpeg" },
      settings.prompt
    )
    return { generationId }
  },
})
