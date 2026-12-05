import { creditsForCost } from "@/lib/billing"
import {
  AUDIO_MODES,
  IMAGE_ASPECT_RATIOS,
  IMAGE_MODELS,
  MUSIC_MODEL,
  SFX_MODEL,
  SPEECH_MAX_CHARACTERS,
  SPEECH_MODELS,
  VIDEO_MODELS,
  getImageModel,
  getSpeechModel,
  getVideoModel,
  type AudioMode,
  type VideoResolution,
} from "@/lib/models"
import { getImageStyle, getVideoPreset } from "@/lib/presets"

export const GENERATION_KINDS = ["video", "image", "audio"] as const
export type GenerationKind = (typeof GENERATION_KINDS)[number]

export type VideoSettings = {
  kind: "video"
  prompt: string
  model: string
  /** Slug of a camera preset from `videoPresets`. */
  preset: string
  duration: number
  aspectRatio: string
  resolution: VideoResolution
  audio: boolean
  /** Rewrite the prompt with a language model before generating. */
  enhance: boolean
  /** Bucket keys of images pinned as the first and last frame. */
  startFrame?: string
  endFrame?: string
}

export type ImageSettings = {
  kind: "image"
  prompt: string
  model: string
  /** Slug of a look from `imageStyles`. */
  style: string
  aspectRatio: string
  enhance: boolean
  /** Bucket key of an image that guides the result. */
  reference?: string
}

export type AudioSettings = {
  kind: "audio"
  mode: AudioMode
  /** The text to speak, or a description of the music or sound. */
  prompt: string
  model: string
  /** Speech only. */
  voice?: string
  /** Music and sound effects only, in seconds. */
  duration?: number
  /** Music only: no vocals. */
  instrumental?: boolean
  /** Sound effects only: make the clip loop seamlessly. */
  loop?: boolean
}

export type GenerationSettings = VideoSettings | ImageSettings | AudioSettings

/** Most images one request may ask for. */
export const MAX_IMAGE_COUNT = 4

export const DEFAULT_VIDEO: VideoSettings = {
  kind: "video",
  prompt: "",
  model: VIDEO_MODELS[0].id,
  preset: "general",
  duration: 5,
  aspectRatio: "16:9",
  resolution: "720p",
  audio: true,
  enhance: true,
}

export const DEFAULT_IMAGE: ImageSettings = {
  kind: "image",
  prompt: "",
  model: IMAGE_MODELS[0].id,
  style: "general",
  aspectRatio: "1:1",
  enhance: true,
}

export const DEFAULT_AUDIO: Record<AudioMode, AudioSettings> = {
  speech: {
    kind: "audio",
    mode: "speech",
    prompt: "",
    model: SPEECH_MODELS[0].id,
    voice: SPEECH_MODELS[0].voices[0].id,
  },
  music: {
    kind: "audio",
    mode: "music",
    prompt: "",
    model: MUSIC_MODEL.id,
    duration: 30,
    instrumental: true,
  },
  sfx: {
    kind: "audio",
    mode: "sfx",
    prompt: "",
    model: SFX_MODEL.id,
    duration: 5,
    loop: false,
  },
}

/** What one generation with these settings costs us, in USD. */
export function estimateCostUsd(settings: GenerationSettings): number {
  if (settings.kind === "video") {
    const model = getVideoModel(settings.model)
    const perSecond =
      (model?.usdPerSecond[settings.resolution] ?? 0) +
      (settings.audio ? (model?.audioUsdPerSecond ?? 0) : 0)
    return perSecond * settings.duration
  }

  if (settings.kind === "image") {
    return getImageModel(settings.model)?.usdPerImage ?? 0
  }

  if (settings.mode === "speech") {
    return (
      (getSpeechModel(settings.model)?.usdPerCharacter ?? 0) *
      settings.prompt.length
    )
  }
  const model = settings.mode === "music" ? MUSIC_MODEL : SFX_MODEL
  return model.usdPerSecond * (settings.duration ?? 0)
}

/** What one generation with these settings is charged, in credits. */
export function estimateCredits(settings: GenerationSettings) {
  return creditsForCost(estimateCostUsd(settings))
}

function isKey(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length < 300
}

function parsePrompt(value: unknown, max = 4000) {
  if (typeof value !== "string") return null
  const prompt = value.trim()
  return prompt && prompt.length <= max ? prompt : null
}

function parseVideo(body: Record<string, unknown>): VideoSettings | null {
  const prompt = parsePrompt(body.prompt)
  const model = getVideoModel(body.model as string)
  if (!prompt || !model) return null

  const { duration, aspectRatio, resolution, audio, enhance, preset } = body
  if (!model.durations.includes(duration as number)) return null
  if (!model.aspectRatios.includes(aspectRatio as string)) return null
  if (!model.resolutions.includes(resolution as VideoResolution)) return null
  if (typeof audio !== "boolean" || typeof enhance !== "boolean") return null
  if (typeof preset !== "string" || !getVideoPreset(preset)) return null

  const startFrame = model.startFrame && isKey(body.startFrame) ? body.startFrame : undefined
  const endFrame = model.endFrame && isKey(body.endFrame) ? body.endFrame : undefined
  // An end frame only means something with a start frame to travel from.
  if (endFrame && !startFrame) return null

  return {
    kind: "video",
    prompt,
    model: model.id,
    preset,
    duration: duration as number,
    aspectRatio: aspectRatio as string,
    resolution: resolution as VideoResolution,
    audio,
    enhance,
    startFrame,
    endFrame,
  }
}

function parseImage(body: Record<string, unknown>): ImageSettings | null {
  const prompt = parsePrompt(body.prompt)
  const model = getImageModel(body.model as string)
  if (!prompt || !model) return null

  const { aspectRatio, enhance, style } = body
  if (!(IMAGE_ASPECT_RATIOS as readonly unknown[]).includes(aspectRatio)) return null
  if (typeof enhance !== "boolean") return null
  if (typeof style !== "string" || !getImageStyle(style)) return null

  return {
    kind: "image",
    prompt,
    model: model.id,
    style,
    aspectRatio: aspectRatio as string,
    enhance,
    reference: model.reference && isKey(body.reference) ? body.reference : undefined,
  }
}

function parseAudio(body: Record<string, unknown>): AudioSettings | null {
  const mode = body.mode as AudioMode
  if (!AUDIO_MODES.includes(mode)) return null

  if (mode === "speech") {
    const prompt = parsePrompt(body.prompt, SPEECH_MAX_CHARACTERS)
    const model = getSpeechModel(body.model as string)
    const voice = model?.voices.find((item) => item.id === body.voice)
    if (!prompt || !model || !voice) return null
    return { kind: "audio", mode, prompt, model: model.id, voice: voice.id }
  }

  const prompt = parsePrompt(body.prompt, 2000)
  const model = mode === "music" ? MUSIC_MODEL : SFX_MODEL
  const duration = body.duration as number
  if (!prompt || !(model.durations as readonly number[]).includes(duration)) {
    return null
  }

  return mode === "music"
    ? {
        kind: "audio",
        mode,
        prompt,
        model: model.id,
        duration,
        instrumental: body.instrumental !== false,
      }
    : {
        kind: "audio",
        mode,
        prompt,
        model: model.id,
        duration,
        loop: body.loop === true,
      }
}

/** Validates untrusted settings. Returns null when they are malformed. */
export function parseSettings(body: unknown): GenerationSettings | null {
  if (typeof body !== "object" || body === null) return null
  const record = body as Record<string, unknown>

  if (record.kind === "video") return parseVideo(record)
  if (record.kind === "image") return parseImage(record)
  if (record.kind === "audio") return parseAudio(record)
  return null
}

/** The short tags shown beside a generation: resolution, length and so on. */
export function describeSettings(settings: GenerationSettings): string[] {
  if (settings.kind === "video") {
    return [settings.resolution, `${settings.duration}s`, settings.aspectRatio]
  }
  if (settings.kind === "image") {
    const style = getImageStyle(settings.style)
    return [
      settings.aspectRatio,
      ...(style && style.slug !== "general" ? [style.name] : []),
    ]
  }
  if (settings.mode === "speech") {
    const voice = getSpeechModel(settings.model)?.voices.find(
      (item) => item.id === settings.voice
    )
    return ["Speech", ...(voice ? [voice.name] : [])]
  }
  return [
    settings.mode === "music" ? "Music" : "Sound effect",
    `${settings.duration}s`,
  ]
}

/** A generation as the browser sees it, served by `/api/generations`. */
export type Job = {
  id: string
  kind: GenerationKind
  settings: GenerationSettings
  credits: number
  createdAt: number
  status: "pending" | "completed" | "error"
  /** Permanent link to the stored result, set once the job has completed. */
  url?: string
  /** For a finished image: the bucket key that lets it be used as an input. */
  inputKey?: string
  error?: string
  /** The teammate who started it. */
  author: { name: string; imageUrl?: string }
  /** Whether the viewer may remove it; never while it is still running. */
  removable: boolean
  /** While pending: the Trigger.dev run doing the work… */
  runId?: string
  /** …and a token that lets this browser read that run, and nothing else. */
  publicAccessToken?: string
}
