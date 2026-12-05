/**
 * The AI Gateway models the studio offers, with what each one accepts and what
 * it costs us. Capabilities and prices come from the gateway's model list
 * (https://ai-gateway.vercel.sh/v1/models); the gateway bill is the source of
 * truth, these figures are what credits are priced from.
 */

export const VIDEO_RESOLUTIONS = ["480p", "720p", "1080p"] as const
export type VideoResolution = (typeof VIDEO_RESOLUTIONS)[number]

/** Pixel sizes for each tier, as landscape width x height. */
export const VIDEO_DIMENSIONS: Record<VideoResolution, [number, number]> = {
  "480p": [864, 480],
  "720p": [1280, 720],
  "1080p": [1920, 1080],
}

export type VideoModel = {
  id: string
  name: string
  description: string
  durations: readonly number[]
  resolutions: readonly VideoResolution[]
  aspectRatios: readonly string[]
  /** Whether a start frame, and an end frame, can be pinned. */
  startFrame: boolean
  endFrame: boolean
  /** USD per second of output at each resolution. */
  usdPerSecond: Partial<Record<VideoResolution, number>>
  /** Extra USD per second when native audio is on. */
  audioUsdPerSecond?: number
}

export const VIDEO_MODELS: VideoModel[] = [
  {
    id: "bytedance/seedance-2.5",
    name: "Seedance 2.5",
    description: "Best quality. Up to 30 seconds at 1080p with native audio.",
    durations: [5, 10, 15, 30],
    resolutions: ["480p", "720p", "1080p"],
    aspectRatios: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"],
    startFrame: true,
    endFrame: true,
    // Billed per token by the gateway; these are the observed per-second rates.
    usdPerSecond: { "480p": 0.103, "720p": 0.231, "1080p": 0.569 },
  },
  {
    id: "bytedance/seedance-2.5-flash",
    name: "Seedance 2.5 Flash",
    description: "Faster and cheaper Seedance for drafts, up to 720p.",
    durations: [5, 10, 15, 30],
    resolutions: ["480p", "720p"],
    aspectRatios: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"],
    startFrame: true,
    endFrame: true,
    usdPerSecond: { "480p": 0.068, "720p": 0.152 },
  },
  {
    id: "google/veo-3.1-fast-generate-001",
    name: "Veo 3.1 Fast",
    description: "Google's fast cinematic model. 4 to 8 seconds, wide or tall.",
    durations: [4, 6, 8],
    resolutions: ["720p", "1080p"],
    aspectRatios: ["16:9", "9:16"],
    startFrame: true,
    endFrame: true,
    usdPerSecond: { "720p": 0.1, "1080p": 0.1 },
    audioUsdPerSecond: 0.05,
  },
  {
    id: "spacexai/grok-imagine-video-1.5",
    name: "Grok Imagine 1.5",
    description: "Quick, inexpensive clips up to 15 seconds.",
    durations: [5, 10, 15],
    resolutions: ["480p", "720p", "1080p"],
    aspectRatios: ["16:9", "9:16", "1:1", "4:3", "3:4"],
    startFrame: true,
    endFrame: false,
    usdPerSecond: { "480p": 0.08, "720p": 0.14, "1080p": 0.25 },
  },
]

export type ImageModel = {
  id: string
  name: string
  description: string
  /** Whether a reference image can guide the result. */
  reference: boolean
  usdPerImage: number
}

export const IMAGE_ASPECT_RATIOS = ["1:1", "16:9", "9:16", "4:3", "3:4"] as const

export const IMAGE_MODELS: ImageModel[] = [
  {
    id: "bfl/flux-3.1-image",
    name: "FLUX 3.1",
    description: "Sharp, photographic all-rounder.",
    reference: false,
    usdPerImage: 0.015,
  },
  {
    id: "bytedance/seedream-5.5",
    name: "Seedream 5.5",
    description: "Precise prompt following and clean text.",
    reference: false,
    usdPerImage: 0.035,
  },
  {
    id: "recraft/recraft-v4.1",
    name: "Recraft V4.1",
    description: "Design-led images with strong typography.",
    reference: false,
    usdPerImage: 0.035,
  },
  {
    id: "spacexai/grok-imagine-image",
    name: "Grok Imagine",
    description: "Very fast with usable quality.",
    reference: false,
    usdPerImage: 0.02,
  },
  {
    id: "meta/muse-image-1.0",
    name: "Muse 1.0",
    description: "Cheapest, and can follow a reference image.",
    reference: true,
    usdPerImage: 0.01,
  },
]

export const AUDIO_MODES = ["speech", "music", "sfx"] as const
export type AudioMode = (typeof AUDIO_MODES)[number]

export type Voice = { id: string; name: string; description: string }

export type SpeechModel = {
  id: string
  name: string
  description: string
  usdPerCharacter: number
  voices: Voice[]
}

export const SPEECH_MODELS: SpeechModel[] = [
  {
    id: "elevenlabs/eleven-v3",
    name: "Eleven v3",
    description: "Most expressive voices.",
    usdPerCharacter: 0.00008,
    voices: [
      { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah", description: "Warm, confident" },
      { id: "CwhRBWXzGAHq8TQ4Fs17", name: "Roger", description: "Easygoing, resonant" },
      { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura", description: "Bright, upbeat" },
      { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie", description: "Relaxed, conversational" },
      { id: "JBFqnCBsd6RMkjVDRZzb", name: "George", description: "Mature storyteller" },
      { id: "hpp4J3VqNfWAUOO0d1Us", name: "Bella", description: "Polished narrator" },
    ],
  },
  {
    id: "openai/tts-1-hd",
    name: "OpenAI TTS HD",
    description: "Clean, neutral narration at low cost.",
    usdPerCharacter: 0.00003,
    voices: [
      { id: "alloy", name: "Alloy", description: "Balanced, neutral" },
      { id: "echo", name: "Echo", description: "Calm, measured" },
      { id: "fable", name: "Fable", description: "Expressive storyteller" },
      { id: "onyx", name: "Onyx", description: "Deep, authoritative" },
      { id: "nova", name: "Nova", description: "Friendly, energetic" },
      { id: "shimmer", name: "Shimmer", description: "Soft, clear" },
    ],
  },
]

/** Music and sound effects each run on a single ElevenLabs model. */
export const MUSIC_MODEL = {
  id: "elevenlabs/music-v2.5",
  name: "Eleven Music v2.5",
  durations: [15, 30, 60, 120],
  usdPerSecond: 0.0025,
} as const

export const SFX_MODEL = {
  id: "elevenlabs/sound-effects-v2",
  name: "Eleven Sound Effects v2",
  durations: [2, 5, 10, 20],
  usdPerSecond: 0.002,
} as const

/** Longest text one speech generation may read. */
export const SPEECH_MAX_CHARACTERS = 4000

/** The cheap text model that rewrites prompts when Enhance is on. */
export const ENHANCE_MODEL = "openai/gpt-4.1-nano"

export function getVideoModel(id: string) {
  return VIDEO_MODELS.find((model) => model.id === id)
}

export function getImageModel(id: string) {
  return IMAGE_MODELS.find((model) => model.id === id)
}

export function getSpeechModel(id: string) {
  return SPEECH_MODELS.find((model) => model.id === id)
}

/** A display name for any model id stored on a generation. */
export function modelName(id: string) {
  return (
    getVideoModel(id)?.name ??
    getImageModel(id)?.name ??
    getSpeechModel(id)?.name ??
    (id === MUSIC_MODEL.id
      ? MUSIC_MODEL.name
      : id === SFX_MODEL.id
        ? SFX_MODEL.name
        : id)
  )
}
