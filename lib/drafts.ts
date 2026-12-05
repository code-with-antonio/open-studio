"use client"

import {
  DEFAULT_AUDIO,
  DEFAULT_IMAGE,
  DEFAULT_VIDEO,
  type AudioSettings,
  type ImageSettings,
  type VideoSettings,
} from "@/lib/generation"
import type { AudioMode } from "@/lib/models"
import { createStore } from "@/lib/store"

/**
 * What is filled in on each creation rail. Kept outside the components so the
 * preset pickers, "Recreate" and "Use as start frame" can change it from
 * other screens, and so it survives moving between them.
 */
export const videoDraft = createStore<VideoSettings>(DEFAULT_VIDEO)

export const imageDraft = createStore<ImageSettings & { count: number }>({
  ...DEFAULT_IMAGE,
  count: 1,
})

export const audioDraft = createStore<{
  mode: AudioMode
  settings: Record<AudioMode, AudioSettings>
}>({ mode: "speech", settings: DEFAULT_AUDIO })

/** How a history feed is laid out. */
export const historyView = createStore<{ layout: "list" | "grid"; size: number }>({
  layout: "list",
  size: 280,
})

/** The address that shows an input image from its bucket key. */
export function inputPreviewUrl(key: string) {
  return `/api/uploads/file?key=${encodeURIComponent(key)}`
}
