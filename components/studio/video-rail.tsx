"use client"

import {
  ClockIcon,
  GemIcon,
  RectangleHorizontalIcon,
  Volume1Icon,
  VolumeXIcon,
} from "lucide-react"

import {
  ImageSlot,
  ModelSelect,
  OptionSelect,
} from "@/components/studio/controls"
import { GenerateButton, useGenerate } from "@/components/studio/generate"
import { Rail } from "@/components/studio/panel"
import { PresetBanner } from "@/components/studio/preset-banner"
import {
  EnhanceToggle,
  PromptBox,
  RailHeading,
  promptToggleClass,
} from "@/components/studio/prompt-box"
import { Toggle } from "@/components/ui/toggle"
import { videoDraft } from "@/lib/drafts"
import { estimateCredits, type VideoSettings } from "@/lib/generation"
import { VIDEO_MODELS, getVideoModel } from "@/lib/models"
import { getVideoPreset, videoPresets } from "@/lib/presets"
import { cn } from "@/lib/utils"

const modelOptions = VIDEO_MODELS.map((model) => ({
  value: model.id,
  label: model.name,
  description: model.description,
}))

/** Keeps a draft within what its model accepts after the model changes. */
function fit(draft: VideoSettings): VideoSettings {
  const model = getVideoModel(draft.model) ?? VIDEO_MODELS[0]
  const pick = <T,>(options: readonly T[], value: T) =>
    options.includes(value) ? value : options[0]
  const startFrame = model.startFrame ? draft.startFrame : undefined

  return {
    ...draft,
    model: model.id,
    duration: pick(model.durations, draft.duration),
    aspectRatio: pick(model.aspectRatios, draft.aspectRatio),
    resolution: pick(model.resolutions, draft.resolution),
    startFrame,
    endFrame: model.endFrame && startFrame ? draft.endFrame : undefined,
  }
}

/** The video generation controls, shown beside every screen under /video. */
export function VideoRail() {
  const draft = videoDraft.use()
  const model = getVideoModel(draft.model) ?? VIDEO_MODELS[0]
  const preset = getVideoPreset(draft.preset) ?? videoPresets[0]
  const update = (changes: Partial<VideoSettings>) =>
    videoDraft.set((current) => fit({ ...current, ...changes }))

  const { generate, starting, problem, ready } = useGenerate<VideoSettings>(
    "video",
    (settings) => videoDraft.set(settings)
  )

  return (
    <Rail>
      <RailHeading>Create video</RailHeading>

      <PresetBanner preset={preset} caption={model.name} href="/video/presets" />

      <div className="flex shrink-0 gap-2 rounded-xl border bg-card p-2">
        <ImageSlot
          label="Start frame"
          value={draft.startFrame}
          onChange={(startFrame) => update({ startFrame })}
        />
        <ImageSlot
          label="End frame"
          value={draft.endFrame}
          onChange={(endFrame) => update({ endFrame })}
          disabled={!model.endFrame || !draft.startFrame}
          disabledReason={
            model.endFrame
              ? "Add a start frame first"
              : `Not on ${model.name}`
          }
        />
      </div>

      <PromptBox
        id="video-prompt"
        value={draft.prompt}
        onChange={(prompt) => update({ prompt })}
        placeholder="Describe your video, like “A woman walking through a neon-lit city at night”."
      >
        <EnhanceToggle
          pressed={draft.enhance}
          onPressedChange={(enhance) => update({ enhance })}
        />
        <Toggle
          size="sm"
          pressed={draft.audio}
          onPressedChange={(audio) => update({ audio })}
          aria-label="Generate audio"
          className={cn(
            promptToggleClass,
            !draft.audio && "text-muted-foreground"
          )}
        >
          {draft.audio ? <Volume1Icon /> : <VolumeXIcon />}
          {draft.audio ? "Sound on" : "Sound off"}
        </Toggle>
      </PromptBox>

      <ModelSelect
        value={draft.model}
        options={modelOptions}
        onChange={(id) => update({ model: id })}
      />

      <div className="grid shrink-0 grid-cols-3 gap-2">
        <OptionSelect
          label="Duration"
          icon={ClockIcon}
          value={draft.duration}
          options={model.durations.map((value) => ({
            value,
            label: `${value}s`,
          }))}
          onChange={(duration) => update({ duration })}
        />
        <OptionSelect
          label="Aspect ratio"
          icon={RectangleHorizontalIcon}
          value={draft.aspectRatio}
          options={model.aspectRatios.map((value) => ({ value, label: value }))}
          onChange={(aspectRatio) => update({ aspectRatio })}
        />
        <OptionSelect
          label="Resolution"
          icon={GemIcon}
          value={draft.resolution}
          options={model.resolutions.map((value) => ({ value, label: value }))}
          onChange={(resolution) => update({ resolution })}
        />
      </div>

      <GenerateButton
        credits={estimateCredits(draft)}
        disabled={!ready || !draft.prompt.trim()}
        starting={starting}
        problem={problem}
        onClick={() => generate(draft)}
      />
    </Rail>
  )
}
