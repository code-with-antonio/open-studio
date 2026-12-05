"use client"

import { useEffect } from "react"
import { useRealtimeRun } from "@trigger.dev/react-hooks"
import {
  AudioLinesIcon,
  MicIcon,
  Music2Icon,
  TriangleAlertIcon,
} from "lucide-react"

import { Spinner } from "@/components/ui/spinner"
import type { GenerationKind, Job } from "@/lib/generation"
import { settleJobs } from "@/lib/jobs"
import { cn } from "@/lib/utils"

const NOUN: Record<GenerationKind, string> = {
  video: "video",
  image: "image",
  audio: "audio",
}

function FailedFrame({ message, compact }: { message?: string; compact?: boolean }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-3 bg-card px-6 text-center">
      <TriangleAlertIcon
        aria-hidden="true"
        className={cn("text-destructive", compact ? "size-6" : "size-9")}
      />
      <div className="flex flex-col items-center gap-1.5">
        <p
          className={cn(
            "font-heading font-bold tracking-[-0.01em] uppercase",
            compact ? "text-sm/4" : "text-lg/5.5"
          )}
        >
          Generation failed
        </p>
        <p className="line-clamp-4 max-w-md text-[13px]/4.75 text-muted-foreground">
          {message} Its credits were returned.
        </p>
      </div>
    </div>
  )
}

/**
 * Follows the job's Trigger.dev run live. The server records how it ends, so
 * once the run is over the jobs are simply loaded again.
 */
function PendingFrame({ job, compact }: { job: Job; compact?: boolean }) {
  const { run, error } = useRealtimeRun(job.runId!, {
    accessToken: job.publicAccessToken!,
    skipColumns: ["payload"],
  })
  const finished = Boolean(run?.finishedAt)

  useEffect(() => {
    if (finished) settleJobs(job.kind)
  }, [finished, job.kind])

  // The run itself may still be going, so the job stays pending and is
  // followed again on the next visit.
  if (error) {
    return (
      <div className="flex size-full items-center justify-center bg-card px-6 text-center text-[13px]/4.75 text-muted-foreground">
        Lost the connection to this generation. Reload to check on it again.
      </div>
    )
  }

  return (
    <div
      className="flex size-full flex-col items-center justify-center gap-4 px-6 text-center"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 60% 70% at 50% 45% in oklab, #D1FE171A 0%, #D1FE1700 70%), linear-gradient(in oklab 135deg, #1A1B1F 0%, #141518 100%)",
      }}
    >
      <Spinner className={cn("text-primary", compact ? "size-7" : "size-11")} />
      <div className="flex flex-col items-center gap-1.5">
        <p
          className={cn(
            "font-heading font-bold tracking-[-0.01em] uppercase",
            compact ? "text-sm/4" : "text-lg/5.5"
          )}
        >
          Generating your {NOUN[job.kind]}
        </p>
        {!compact && (
          <p className="text-[13px]/4 text-muted-foreground">
            {job.kind === "video"
              ? "This can take a few minutes. You can keep creating."
              : "This usually takes under a minute."}
          </p>
        )}
      </div>
    </div>
  )
}

const AUDIO_ICONS = { speech: MicIcon, music: Music2Icon, sfx: AudioLinesIcon }

/**
 * What a generation looks like right now: its player or picture once done,
 * progress while it runs, the reason if it failed. Fills its parent.
 * `preview` shows a still, silent version for grid tiles.
 */
export function JobFrame({ job, preview }: { job: Job; preview?: boolean }) {
  if (job.status === "error") {
    return <FailedFrame message={job.error} compact={preview || job.kind === "audio"} />
  }

  if (job.status === "pending") {
    if (!job.runId || !job.publicAccessToken) {
      return (
        <FailedFrame
          message="This generation can no longer be tracked."
          compact={preview || job.kind === "audio"}
        />
      )
    }
    return <PendingFrame job={job} compact={preview || job.kind === "audio"} />
  }

  if (job.kind === "video") {
    return (
      <video
        // The fragment makes browsers show the first frame as the poster.
        src={preview ? `${job.url}#t=0.1` : job.url}
        controls={!preview}
        muted={preview}
        preload="metadata"
        playsInline
        aria-label={job.settings.prompt}
        className={cn(
          "size-full bg-black",
          preview ? "object-cover" : "object-contain"
        )}
      />
    )
  }

  if (job.kind === "image") {
    return (
      // A signed bucket link behind a redirect; next/image cannot proxy it.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={job.url}
        alt={job.settings.prompt}
        loading="lazy"
        className={cn(
          "size-full bg-black",
          preview ? "object-cover" : "object-contain"
        )}
      />
    )
  }

  const Icon =
    AUDIO_ICONS[job.settings.kind === "audio" ? job.settings.mode : "speech"]

  return (
    <div className="flex size-full flex-col justify-center gap-3 bg-card p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <p className="line-clamp-2 text-[13px]/4.75 text-foreground/90">
          {job.settings.prompt}
        </p>
      </div>
      {!preview && (
        <audio src={job.url} controls preload="metadata" className="h-10 w-full" />
      )}
    </div>
  )
}
