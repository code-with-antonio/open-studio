"use client"

import { ImagesIcon, RectangleHorizontalIcon } from "lucide-react"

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
} from "@/components/studio/prompt-box"
import { imageDraft } from "@/lib/drafts"
import {
  MAX_IMAGE_COUNT,
  estimateCredits,
  type ImageSettings,
} from "@/lib/generation"
import {
  IMAGE_ASPECT_RATIOS,
  IMAGE_MODELS,
  getImageModel,
} from "@/lib/models"
import { getImageStyle, imageStyles } from "@/lib/presets"

const modelOptions = IMAGE_MODELS.map((model) => ({
  value: model.id,
  label: model.name,
  description: model.description,
}))

const ratioOptions = IMAGE_ASPECT_RATIOS.map((value) => ({ value, label: value }))

const countOptions = Array.from({ length: MAX_IMAGE_COUNT }, (_, index) => ({
  value: index + 1,
  label: index === 0 ? "1 image" : `${index + 1} images`,
}))

/** The image generation controls, shown beside every screen under /image. */
export function ImageRail() {
  const { count, ...draft } = imageDraft.use()
  const model = getImageModel(draft.model) ?? IMAGE_MODELS[0]
  const style = getImageStyle(draft.style) ?? imageStyles[0]
  const update = (changes: Partial<ImageSettings & { count: number }>) =>
    imageDraft.set((current) => {
      const next = { ...current, ...changes }
      // A reference only travels with a model that can read one.
      return getImageModel(next.model)?.reference
        ? next
        : { ...next, reference: undefined }
    })

  const { generate, starting, problem, ready } = useGenerate<ImageSettings>(
    "image",
    (settings, resumedCount) =>
      imageDraft.set({ ...settings, count: resumedCount })
  )

  return (
    <Rail>
      <RailHeading>Create image</RailHeading>

      <PresetBanner preset={style} caption={model.name} href="/image/styles" />

      <div className="flex shrink-0 rounded-xl border bg-card p-2">
        <ImageSlot
          label="Reference image"
          value={draft.reference}
          onChange={(reference) => update({ reference })}
          disabled={!model.reference}
          disabledReason="Pick Muse 1.0 to use a reference"
        />
      </div>

      <PromptBox
        id="image-prompt"
        value={draft.prompt}
        onChange={(prompt) => update({ prompt })}
        placeholder="Describe your image, like “A greenhouse on a cliff above the clouds at golden hour”."
      >
        <EnhanceToggle
          pressed={draft.enhance}
          onPressedChange={(enhance) => update({ enhance })}
        />
      </PromptBox>

      <ModelSelect
        value={draft.model}
        options={modelOptions}
        onChange={(id) => update({ model: id })}
      />

      <div className="grid shrink-0 grid-cols-2 gap-2">
        <OptionSelect
          label="Aspect ratio"
          icon={RectangleHorizontalIcon}
          value={draft.aspectRatio}
          options={ratioOptions}
          onChange={(aspectRatio) => update({ aspectRatio })}
        />
        <OptionSelect
          label="Number of images"
          icon={ImagesIcon}
          value={count}
          options={countOptions}
          onChange={(next) => update({ count: next })}
        />
      </div>

      <GenerateButton
        credits={estimateCredits(draft) * count}
        disabled={!ready || !draft.prompt.trim()}
        starting={starting}
        problem={problem}
        onClick={() => generate(draft, count)}
      />
    </Rail>
  )
}
