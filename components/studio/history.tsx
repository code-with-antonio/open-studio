"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@clerk/nextjs"
import {
  ArrowRightLeftIcon,
  DownloadIcon,
  LayoutGridIcon,
  Maximize2Icon,
  PlayIcon,
  Rows2Icon,
  Trash2Icon,
} from "lucide-react"

import { recreate } from "@/components/studio/job-actions"
import { JobFrame } from "@/components/studio/job-frame"
import { PanelHeader, PanelTabs } from "@/components/studio/panel"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatCredits } from "@/lib/billing"
import { historyView } from "@/lib/drafts"
import { describeSettings, type GenerationKind } from "@/lib/generation"
import { removeJob, useJobs, useJobsLoaded, type Job } from "@/lib/jobs"
import { modelName } from "@/lib/models"
import { cn } from "@/lib/utils"

const viewToggleClass =
  "gap-1.5 rounded-md text-[13px] text-muted-foreground aria-pressed:bg-secondary aria-pressed:font-semibold aria-pressed:text-foreground"

const FRAME_HEIGHT: Record<GenerationKind, string> = {
  video: "h-122",
  image: "h-122",
  audio: "h-36",
}

export function formatTimestamp(createdAt: number) {
  return new Date(createdAt).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

export function Author({ job, className }: { job: Job; className?: string }) {
  return (
    <p className={cn("flex items-center gap-1.5 text-xs/4 text-soft", className)}>
      <Avatar className="size-4.5 after:hidden">
        <AvatarImage src={job.author.imageUrl} alt="" />
        <AvatarFallback className="text-[9px]">
          {job.author.name.slice(0, 1)}
        </AvatarFallback>
      </Avatar>
      <span className="truncate">{job.author.name}</span>
    </p>
  )
}

/** The details and actions column beside each item in the list. */
function JobMeta({ job }: { job: Job }) {
  const router = useRouter()

  return (
    <div className="flex w-42 shrink-0 flex-col gap-2.5 py-1.5">
      {job.status === "pending" && (
        <p className="flex items-center gap-1.5 text-xs/4 font-semibold text-primary">
          <span className="size-1.5 rounded-full bg-primary" />
          In progress
        </p>
      )}
      <p className="text-[13px]/4 font-semibold">{modelName(job.settings.model)}</p>
      <ul className="flex flex-wrap gap-1.5">
        {describeSettings(job.settings).map((spec) => (
          <li key={spec}>
            <Badge
              variant="secondary"
              className="h-6 rounded-sm bg-muted px-2 text-[11px] text-soft"
            >
              {spec}
            </Badge>
          </li>
        ))}
      </ul>
      <Author job={job} />
      <p className="text-xs/4 text-faint">
        {formatTimestamp(job.createdAt)} · {formatCredits(job.credits)} credits
      </p>
      {job.kind !== "audio" && (
        <p className="line-clamp-5 text-xs/4.5 text-muted-foreground">
          {job.settings.prompt}
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-1.5 pb-1.5">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            recreate(job)
            router.push(`/${job.kind}`)
          }}
          className="rounded-md text-xs font-semibold"
        >
          <ArrowRightLeftIcon data-icon="inline-start" />
          Recreate
        </Button>
        {job.url && (
          <a
            href={`${job.url}?download`}
            aria-label="Download"
            className={cn(
              buttonVariants({ variant: "secondary", size: "icon-sm" }),
              "rounded-md"
            )}
          >
            <DownloadIcon />
          </a>
        )}
        {job.removable && (
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label="Remove"
            onClick={() => removeJob(job)}
            className="rounded-md"
          >
            <Trash2Icon />
          </Button>
        )}
      </div>
    </div>
  )
}

function ListItem({ job }: { job: Job }) {
  const openable = job.status === "completed" && job.kind === "image"

  return (
    <li className={cn("flex shrink-0 gap-4", job.kind === "audio" && "items-stretch")}>
      <div
        className={cn(
          "relative min-w-0 flex-1 overflow-clip rounded-xl border",
          FRAME_HEIGHT[job.kind]
        )}
      >
        <JobFrame job={job} />
        {openable && (
          <Link
            href={`/${job.kind}/history/${job.id}`}
            className="absolute inset-0 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <span className="sr-only">Open image</span>
          </Link>
        )}
      </div>
      <JobMeta job={job} />
    </li>
  )
}

function GridItem({ job }: { job: Job }) {
  return (
    <li
      className={cn(
        "relative overflow-clip rounded-xl border",
        job.kind === "audio" ? "h-28" : "aspect-4/3"
      )}
    >
      <JobFrame job={job} preview />
      {job.status === "completed" && (
        <Link
          href={`/${job.kind}/history/${job.id}`}
          className="group absolute inset-0 flex items-center justify-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          {job.kind !== "image" && (
            <span className="flex size-11 items-center justify-center rounded-full bg-background/55 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <PlayIcon className="size-4 fill-current" />
            </span>
          )}
          <span className="sr-only">Open</span>
        </Link>
      )}
    </li>
  )
}

const EMPTY_COPY: Record<GenerationKind, string> = {
  video: "Videos your organization generates show up here.",
  image: "Images your organization generates show up here.",
  audio: "Speech, music and sound effects your organization generates show up here.",
}

/**
 * The history feed for one studio: everything the active organization has
 * generated, as a list or a grid. The detail view, a nested route, opens over
 * it as `children`.
 */
export function History({
  kind,
  children,
}: {
  kind: GenerationKind
  children: React.ReactNode
}) {
  const { isLoaded, isSignedIn } = useAuth()
  const jobs = useJobs(kind)
  const jobsLoaded = useJobsLoaded(kind)
  const view = historyView.use()

  return (
    <>
      <PanelHeader>
        <PanelTabs kind={kind} />
        <div className="flex items-center gap-4">
          {view.layout === "grid" && (
            <div className="flex items-center gap-2.5">
              <Maximize2Icon
                aria-hidden="true"
                className="size-3.5 text-muted-foreground"
              />
              <Slider
                value={[view.size]}
                min={180}
                max={480}
                step={20}
                onValueChange={(value) =>
                  historyView.set((current) => ({
                    ...current,
                    size: Array.isArray(value) ? value[0] : value,
                  }))
                }
                aria-label="Thumbnail size"
                className="data-horizontal:w-24"
              />
            </div>
          )}
          <ToggleGroup
            value={[view.layout]}
            onValueChange={([layout]) => {
              if (layout === "list" || layout === "grid") {
                historyView.set((current) => ({ ...current, layout }))
              }
            }}
            spacing={0.5}
            aria-label="Layout"
          >
            <ToggleGroupItem value="list" className={viewToggleClass}>
              <Rows2Icon data-icon="inline-start" />
              List
            </ToggleGroupItem>
            <ToggleGroupItem value="grid" className={viewToggleClass}>
              <LayoutGridIcon data-icon="inline-start" />
              Grid
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </PanelHeader>

      {jobs.length === 0 && (!isLoaded || !jobsLoaded) ? (
        <div className="flex-1" aria-busy="true" />
      ) : jobs.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-8 text-center">
          <p className="font-heading text-lg/5.5 font-bold tracking-[-0.01em] uppercase">
            Nothing here yet
          </p>
          <p className="max-w-sm text-[13px]/4.75 text-muted-foreground">
            {isLoaded && !isSignedIn
              ? "Sign in to see what your organization has generated."
              : EMPTY_COPY[kind]}
          </p>
        </div>
      ) : view.layout === "list" ? (
        <ul className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
          {jobs.map((job) => (
            <ListItem key={job.id} job={job} />
          ))}
        </ul>
      ) : (
        <ul
          className="grid flex-1 content-start gap-2.5 overflow-y-auto px-4 pb-4"
          style={{
            gridTemplateColumns: `repeat(auto-fill, minmax(${view.size}px, 1fr))`,
          }}
        >
          {jobs.map((job) => (
            <GridItem key={job.id} job={job} />
          ))}
        </ul>
      )}

      {children}
    </>
  )
}
