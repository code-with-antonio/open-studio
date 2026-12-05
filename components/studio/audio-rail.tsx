"use client"

import {
  ClockIcon,
  MicIcon,
  MicOffIcon,
  RepeatIcon,
  UserIcon,
} from "lucide-react"

import { ModelSelect, OptionSelect } from "@/components/studio/controls"
import { GenerateButton, useGenerate } from "@/components/studio/generate"
import { Rail } from "@/components/studio/panel"
import { PromptBox, promptToggleClass } from "@/components/studio/prompt-box"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toggle } from "@/components/ui/toggle"
import { audioDraft } from "@/lib/drafts"
import { estimateCredits, type AudioSettings } from "@/lib/generation"
import {
  MUSIC_MODEL,
  SFX_MODEL,
  SPEECH_MAX_CHARACTERS,
  SPEECH_MODELS,
  getSpeechModel,
  type AudioMode,
} from "@/lib/models"
import { cn } from "@/lib/utils"

const tabClass =
  "h-9 flex-none px-0 text-muted-foreground data-active:font-semibold group-data-horizontal/tabs:after:-bottom-px group-data-horizontal/tabs:after:bg-primary"

const speechModelOptions = SPEECH_MODELS.map((model) => ({
  value: model.id,
  label: model.name,
  description: model.description,
}))

const COPY: Record<AudioMode, { tab: string; label: string; placeholder: string }> = {
  speech: {
    tab: "Speech",
    label: "Script",
    placeholder: "Type what the voice should say.",
  },
  music: {
    tab: "Music",
    label: "Describe the track",
    placeholder:
      "Describe the music, like “Warm lo-fi hip hop with dusty drums and a mellow Rhodes”.",
  },
  sfx: {
    tab: "Sound effects",
    label: "Describe the sound",
    placeholder:
      "Describe the sound, like “Heavy wooden door creaking open in a stone hall”.",
  },
}

const seconds = (durations: readonly number[]) =>
  durations.map((value) => ({
    value,
    label: value >= 60 ? `${value / 60} min` : `${value}s`,
  }))

/** The audio generation controls, shown beside every screen under /audio. */
export function AudioRail() {
  const { mode, settings } = audioDraft.use()
  const draft = settings[mode]
  const update = (changes: Partial<AudioSettings>) =>
    audioDraft.set((current) => ({
      ...current,
      settings: {
        ...current.settings,
        [mode]: { ...current.settings[mode], ...changes },
      },
    }))

  const { generate, starting, problem, ready } = useGenerate<AudioSettings>(
    "audio",
    (resumed) =>
      audioDraft.set((current) => ({
        mode: resumed.mode,
        settings: { ...current.settings, [resumed.mode]: resumed },
      }))
  )

  const speechModel = getSpeechModel(draft.model) ?? SPEECH_MODELS[0]
  const copy = COPY[mode]

  return (
    <Rail>
      <Tabs
        value={mode}
        onValueChange={(next) =>
          audioDraft.set((current) => ({ ...current, mode: next as AudioMode }))
        }
        className="shrink-0"
      >
        <TabsList
          variant="line"
          className="w-full justify-start gap-5 border-b p-0 group-data-horizontal/tabs:h-9"
        >
          {(Object.keys(COPY) as AudioMode[]).map((value) => (
            <TabsTrigger key={value} value={value} className={tabClass}>
              {COPY[value].tab}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <PromptBox
        id="audio-prompt"
        label={copy.label}
        value={draft.prompt}
        onChange={(prompt) => update({ prompt })}
        placeholder={copy.placeholder}
        maxLength={mode === "speech" ? SPEECH_MAX_CHARACTERS : 2000}
        className="min-h-56"
      >
        {mode === "music" && (
          <Toggle
            size="sm"
            pressed={draft.instrumental ?? true}
            onPressedChange={(instrumental) => update({ instrumental })}
            aria-label="Instrumental only"
            className={cn(
              promptToggleClass,
              !draft.instrumental && "text-muted-foreground"
            )}
          >
            {draft.instrumental ? <MicOffIcon /> : <MicIcon />}
            {draft.instrumental ? "Instrumental" : "With vocals"}
          </Toggle>
        )}
        {mode === "sfx" && (
          <Toggle
            size="sm"
            pressed={draft.loop ?? false}
            onPressedChange={(loop) => update({ loop })}
            aria-label="Seamless loop"
            className={cn(
              promptToggleClass,
              !draft.loop && "text-muted-foreground"
            )}
          >
            <RepeatIcon />
            {draft.loop ? "Loop on" : "Loop off"}
          </Toggle>
        )}
      </PromptBox>

      {mode === "speech" ? (
        <>
          <ModelSelect
            value={speechModel.id}
            options={speechModelOptions}
            onChange={(id) =>
              // Voices belong to a model, so switching resets the voice.
              update({ model: id, voice: getSpeechModel(id)?.voices[0].id })
            }
          />
          <OptionSelect
            label="Voice"
            icon={UserIcon}
            value={draft.voice ?? speechModel.voices[0].id}
            options={speechModel.voices.map((voice) => ({
              value: voice.id,
              label: `${voice.name} · ${voice.description}`,
            }))}
            onChange={(voice) => update({ voice })}
            className="shrink-0"
          />
        </>
      ) : (
        <>
          <div className="flex h-14 shrink-0 flex-col justify-center gap-0.5 rounded-xl border px-3.5">
            <span className="text-[11px]/3.5 text-muted-foreground">Model</span>
            <span className="text-sm/4.5 font-semibold">
              {mode === "music" ? MUSIC_MODEL.name : SFX_MODEL.name}
            </span>
          </div>
          <OptionSelect
            label="Length"
            icon={ClockIcon}
            value={draft.duration ?? 0}
            options={seconds(
              mode === "music" ? MUSIC_MODEL.durations : SFX_MODEL.durations
            )}
            onChange={(duration) => update({ duration })}
            className="shrink-0"
          />
        </>
      )}

      <GenerateButton
        credits={estimateCredits(draft)}
        disabled={!ready || !draft.prompt.trim()}
        starting={starting}
        problem={problem}
        onClick={() => generate({ ...draft, prompt: draft.prompt.trim() })}
      />
    </Rail>
  )
}
