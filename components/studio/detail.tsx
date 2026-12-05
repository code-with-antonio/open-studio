"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRightLeftIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  ImageIcon,
  Trash2Icon,
  VideoIcon,
  XIcon,
} from "lucide-react"

import { Author, formatTimestamp } from "@/components/studio/history"
import {
  recreate,
  referenceImage,
  animateImage,
} from "@/components/studio/job-actions"
import { JobFrame } from "@/components/studio/job-frame"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { formatCredits } from "@/lib/billing"
import type { GenerationKind, Job } from "@/lib/generation"
import { removeJob, useJobs } from "@/lib/jobs"
import { getSpeechModel, modelName } from "@/lib/models"
import { getImageStyle, getVideoPreset } from "@/lib/presets"
import { cn } from "@/lib/utils"

const actionClass = "h-11 rounded-lg text-sm font-semibold"

const TITLE: Record<GenerationKind, string> = {
  video: "Video",
  image: "Image",
  audio: "Audio",
}

function details(job: Job) {
  const settings = job.settings
  const rows = [{ label: "Model", value: modelName(settings.model) }]

  if (settings.kind === "video") {
    rows.push(
      { label: "Preset", value: getVideoPreset(settings.preset)?.name ?? "General" },
      { label: "Duration", value: `${settings.duration}s` },
      {
        label: "Resolution",
        value: `${settings.resolution} · ${settings.aspectRatio}`,
      },
      { label: "Sound", value: settings.audio ? "On" : "Off" }
    )
  } else if (settings.kind === "image") {
    rows.push(
      { label: "Style", value: getImageStyle(settings.style)?.name ?? "General" },
      { label: "Aspect ratio", value: settings.aspectRatio }
    )
  } else if (settings.mode === "speech") {
    const voice = getSpeechModel(settings.model)?.voices.find(
      (item) => item.id === settings.voice
    )
    rows.push({ label: "Voice", value: voice?.name ?? "Default" })
  } else {
    rows.push(
      {
        label: "Type",
        value: settings.mode === "music" ? "Music" : "Sound effect",
      },
      { label: "Length", value: `${settings.duration}s` }
    )
  }

  rows.push(
    { label: "Credits", value: formatCredits(job.credits) },
    { label: "Created", value: formatTimestamp(job.createdAt) }
  )
  return rows
}

function CopyPrompt({ prompt }: { prompt: string }) {
  const [copied, setCopied] = useState(false)

  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={async () => {
        await navigator.clipboard.writeText(prompt).catch(() => {})
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
      className="-my-1 -mr-2 text-xs font-medium text-soft"
    >
      {copied ? (
        <CheckIcon data-icon="inline-start" />
      ) : (
        <CopyIcon data-icon="inline-start" />
      )}
      {copied ? "Copied" : "Copy"}
    </Button>
  )
}

/** Full-screen view of one generation, over its history feed. */
export function GenerationDetail({
  kind,
  id,
}: {
  kind: GenerationKind
  id: string
}) {
  const router = useRouter()
  const job = useJobs(kind).find((item) => item.id === id)
  const close = () => router.push(`/${kind}/history`)

  // Still loading, or it was removed: the feed underneath says the rest.
  if (!job) return null

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="top-0 left-0 flex h-full max-w-none translate-x-0 translate-y-0 gap-0 rounded-none bg-background/85 p-0 ring-0 sm:max-w-none"
      >
        <div className="flex min-w-0 flex-1 items-center justify-center p-10">
          <div
            className={cn(
              "w-full overflow-clip rounded-xl",
              kind === "audio" ? "max-w-xl" : "h-full"
            )}
          >
            <JobFrame job={job} />
          </div>
        </div>

        <aside className="flex w-87 shrink-0 flex-col justify-between gap-4 overflow-y-auto border-l bg-panel p-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <DialogTitle className="font-sans text-sm/4.5 font-semibold">
                  {TITLE[kind]}
                </DialogTitle>
                <DialogDescription render={<div />} className="text-xs/4">
                  <Author job={job} />
                </DialogDescription>
              </div>
              <DialogClose
                render={
                  <Button variant="ghost" size="icon" className="rounded-md" />
                }
              >
                <XIcon />
                <span className="sr-only">Close</span>
              </DialogClose>
            </div>

            <section className="flex flex-col gap-2.5 rounded-[12px] border bg-card p-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px]/3.5 font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  {job.settings.kind === "audio" && job.settings.mode === "speech"
                    ? "Script"
                    : "Prompt"}
                </h3>
                <CopyPrompt prompt={job.settings.prompt} />
              </div>
              <p className="max-h-48 overflow-y-auto text-[13px]/5 whitespace-pre-wrap text-foreground/90">
                {job.settings.prompt}
              </p>
            </section>

            <dl className="flex flex-col rounded-[12px] border bg-card px-3.5 py-1">
              {details(job).map((detail, index) => (
                <div key={detail.label} className="flex flex-col">
                  {index > 0 && <Separator />}
                  <div className="flex h-10 items-center justify-between gap-3 text-[13px]/4">
                    <dt className="text-muted-foreground">{detail.label}</dt>
                    <dd className="truncate font-semibold">{detail.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-col gap-2 pb-0.75">
            <Button
              onClick={() => {
                recreate(job)
                router.push(`/${kind}`)
              }}
              className={`${actionClass} shadow-[0_3px_0_var(--color-primary-shadow)]`}
            >
              <ArrowRightLeftIcon data-icon="inline-start" />
              Recreate
            </Button>
            {job.inputKey && (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    animateImage(job)
                    router.push("/video")
                  }}
                  className={actionClass}
                >
                  <VideoIcon data-icon="inline-start" />
                  Animate
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    referenceImage(job)
                    router.push("/image")
                  }}
                  className={actionClass}
                >
                  <ImageIcon data-icon="inline-start" />
                  Reference
                </Button>
              </div>
            )}
            <div className="flex gap-2">
              {job.url && (
                <a
                  href={`${job.url}?download`}
                  className={cn(
                    buttonVariants({ variant: "secondary" }),
                    actionClass,
                    "flex-1"
                  )}
                >
                  <DownloadIcon data-icon="inline-start" />
                  Download
                </a>
              )}
              {job.removable && (
                <Button
                  variant="secondary"
                  aria-label="Remove"
                  onClick={() => {
                    void removeJob(job)
                    close()
                  }}
                  className="size-11 rounded-lg"
                >
                  <Trash2Icon />
                </Button>
              )}
            </div>
          </div>
        </aside>
      </DialogContent>
    </Dialog>
  )
}
