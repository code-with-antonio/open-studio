"use client"

import { audioDraft, imageDraft, videoDraft } from "@/lib/drafts"
import type { Job } from "@/lib/generation"
import { getImageModel, getVideoModel } from "@/lib/models"

/** Loads a generation's settings back into its rail, ready to run again. */
export function recreate(job: Job) {
  const settings = job.settings
  if (settings.kind === "video") {
    videoDraft.set(settings)
  } else if (settings.kind === "image") {
    imageDraft.set((current) => ({ ...settings, count: current.count }))
  } else {
    audioDraft.set((current) => ({
      mode: settings.mode,
      settings: { ...current.settings, [settings.mode]: settings },
    }))
  }
}

/** Pins a finished image as the start frame of the next video. */
export function animateImage(job: Job) {
  if (!job.inputKey) return
  const inputKey = job.inputKey
  videoDraft.set((current) => {
    // Every video model takes a start frame; keep the current one if it does.
    const model = getVideoModel(current.model)?.startFrame
      ? current.model
      : "bytedance/seedance-2.5"
    return {
      ...current,
      model,
      startFrame: inputKey,
      prompt: current.prompt || job.settings.prompt,
    }
  })
}

/** Uses a finished image as the reference for the next image. */
export function referenceImage(job: Job) {
  if (!job.inputKey) return
  const inputKey = job.inputKey
  imageDraft.set((current) => ({
    ...current,
    // Only some models can read a reference; switch to one that can.
    model: getImageModel(current.model)?.reference
      ? current.model
      : "meta/muse-image-1.0",
    reference: inputKey,
  }))
}
