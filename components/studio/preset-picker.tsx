"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { SearchIcon, XIcon } from "lucide-react"

import { PresetCard } from "@/components/preset-card"
import { PanelHeader } from "@/components/studio/panel"
import { buttonVariants } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { imageDraft, videoDraft } from "@/lib/drafts"
import { imageStyles, videoPresets } from "@/lib/presets"
import { cn } from "@/lib/utils"

/**
 * The full-panel picker for video presets or image styles. Choosing one sets
 * it on the rail's draft and returns to the studio.
 */
export function PresetPicker({ kind }: { kind: "video" | "image" }) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const video = videoDraft.use()
  const image = imageDraft.use()

  const noun = kind === "video" ? "presets" : "styles"
  const items = kind === "video" ? videoPresets : imageStyles
  const selected = kind === "video" ? video.preset : image.style
  const matches = items.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase())
  )

  function choose(slug: string) {
    if (kind === "video") {
      videoDraft.set((current) => ({ ...current, preset: slug }))
    } else {
      imageDraft.set((current) => ({ ...current, style: slug }))
    }
    router.push(`/${kind}`)
  }

  return (
    <>
      <PanelHeader className="h-15">
        <h1 className="font-heading text-base/5 font-bold uppercase">
          {kind === "video" ? "Choose a preset" : "Choose a style"}
        </h1>
        <div className="flex items-center gap-2">
          <InputGroup className="h-9 w-50 border-transparent dark:bg-muted">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${noun}`}
              aria-label={`Search ${noun}`}
            />
          </InputGroup>
          <Link
            href={`/${kind}`}
            className={cn(
              buttonVariants({ variant: "secondary", size: "icon-lg" }),
              "bg-muted"
            )}
          >
            <XIcon />
            <span className="sr-only">Close picker</span>
          </Link>
        </div>
      </PanelHeader>
      {matches.length === 0 ? (
        <p className="flex flex-1 items-center justify-center text-[13px] text-muted-foreground">
          No {noun} match “{query.trim()}”.
        </p>
      ) : (
        <div className="grid flex-1 grid-cols-[repeat(auto-fill,minmax(190px,1fr))] content-start gap-2.5 overflow-y-auto px-4 pt-1 pb-4">
          {matches.map((item) => (
            <PresetCard
              key={item.slug}
              preset={item}
              selected={item.slug === selected}
              onSelect={() => choose(item.slug)}
              className="aspect-200/272"
            />
          ))}
        </div>
      )}
    </>
  )
}
