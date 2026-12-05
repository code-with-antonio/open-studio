"use client"

import { useRef, useState } from "react"
import { useAuth, useClerk } from "@clerk/nextjs"
import { ImageIcon, XIcon, type LucideIcon } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { inputPreviewUrl } from "@/lib/drafts"
import { cn } from "@/lib/utils"

type Option<T> = { value: T; label: string; description?: string }

/** A compact setting on a rail: an icon, the current value, a menu of choices. */
export function OptionSelect<T extends string | number>({
  label,
  icon: Icon,
  value,
  options,
  onChange,
  className,
}: {
  label: string
  icon?: LucideIcon
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => onChange(next as T)}
    >
      <SelectTrigger
        aria-label={label}
        className={cn(
          "h-10 w-full gap-1.75 rounded-[12px] px-3 text-[13px] font-semibold data-[size=default]:h-10",
          className
        )}
      >
        {Icon && <Icon aria-hidden="true" />}
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="min-w-40">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** The tall model picker: name on the trigger, name and blurb in the menu. */
export function ModelSelect({
  value,
  options,
  onChange,
}: {
  value: string
  options: Option<string>[]
  onChange: (value: string) => void
}) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => onChange(next as string)}
    >
      <SelectTrigger
        aria-label="Model"
        className="h-14 w-full shrink-0 rounded-xl px-3.5 data-[size=default]:h-14"
      >
        <span className="flex flex-col items-start gap-0.5">
          <span className="text-[11px]/3.5 text-muted-foreground">Model</span>
          <span className="text-sm/4.5 font-semibold">
            <SelectValue />
          </span>
        </span>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            label={option.label}
            className="py-2"
          >
            <span className="flex flex-col items-start gap-0.5 whitespace-normal">
              <span className="font-semibold">{option.label}</span>
              <span className="text-xs/4 text-muted-foreground">
                {option.description}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * A slot for an input image: start frame, end frame or reference. Clicking
 * uploads a JPEG or PNG to the organization's bucket space and hands back its
 * key; a filled slot shows the image and can be cleared.
 */
export function ImageSlot({
  label,
  value,
  onChange,
  disabled,
  disabledReason,
  className,
}: {
  label: string
  /** Bucket key of the current image. */
  value?: string
  onChange: (key: string | undefined) => void
  disabled?: boolean
  disabledReason?: string
  className?: string
}) {
  const clerk = useClerk()
  const { isSignedIn } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function upload(file: File) {
    setUploading(true)
    setError(null)
    try {
      const body = new FormData()
      body.set("file", file)
      const response = await fetch("/api/uploads", { method: "POST", body })
      const result: { key?: string; error?: string } = await response
        .json()
        .catch(() => ({}))
      if (!response.ok || !result.key) {
        throw new Error(result.error ?? "Upload failed.")
      }
      onChange(result.key)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.")
    } finally {
      setUploading(false)
    }
  }

  const frameClass = cn(
    "relative flex h-26 min-w-0 flex-1 flex-col items-center justify-center gap-2 overflow-clip rounded-lg border border-dashed border-input bg-muted text-xs font-medium text-subtle",
    className
  )

  if (value) {
    return (
      <div className={cn(frameClass, "border-solid")}>
        {/* A signed bucket link behind a redirect; next/image cannot proxy it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={inputPreviewUrl(value)}
          alt={label}
          className="absolute inset-0 size-full object-cover"
        />
        <span className="absolute bottom-1.5 left-1.5 rounded-sm bg-background/75 px-1.5 py-0.5 text-[10px]/3.5 font-semibold text-foreground">
          {label}
        </span>
        <button
          type="button"
          onClick={() => onChange(undefined)}
          aria-label={`Remove ${label.toLowerCase()}`}
          className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-md bg-background/75 text-foreground outline-none hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <XIcon className="size-3.5" />
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      disabled={disabled || uploading}
      title={disabled ? disabledReason : undefined}
      onClick={() => {
        // Uploads belong to an organization, so they need a session.
        if (!isSignedIn) clerk.openSignIn()
        else input.current?.click()
      }}
      className={cn(
        frameClass,
        "outline-none transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-muted"
      )}
    >
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file) void upload(file)
        }}
      />
      <span className="absolute top-1.5 right-2 text-[10px]/3 text-faint">
        Optional
      </span>
      <span className="flex size-8 items-center justify-center rounded-[9px] bg-raised text-soft">
        {uploading ? <Spinner /> : <ImageIcon aria-hidden="true" className="size-4" />}
      </span>
      <span className={cn("px-2 text-center", error && "text-destructive")}>
        {error ?? (disabled && disabledReason ? disabledReason : label)}
      </span>
    </button>
  )
}
