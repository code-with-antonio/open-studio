import Image from "next/image"
import Link from "next/link"

import type { Preset } from "@/lib/presets"
import { cn } from "@/lib/utils"

type PresetCardProps = {
  preset: Preset
  selected?: boolean
  /** Renders the card as a link instead of a button. */
  href?: string
  onSelect?: () => void
  className?: string
}

export function PresetCard({
  preset,
  selected = false,
  href,
  onSelect,
  className,
}: PresetCardProps) {
  const classes = cn(
    "group relative flex items-end overflow-clip rounded-[12px] border-2 border-transparent p-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
    selected && "border-primary",
    className
  )
  const content = (
    <>
      <Image
        src={preset.image}
        alt=""
        fill
        sizes="(min-width: 1280px) 17vw, (min-width: 768px) 33vw, 50vw"
        className="object-cover transition-transform duration-300 group-hover:scale-103"
      />
      {/* Darkens the bottom of the artwork so the name stays readable. */}
      <span className="absolute inset-0 bg-linear-to-b from-transparent from-45% to-background/85" />
      <span
        className={cn(
          "relative font-heading text-[17px]/5 font-bold uppercase",
          selected && "text-primary"
        )}
      >
        {preset.name}
      </span>
    </>
  )

  if (href) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    )
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={classes}
    >
      {content}
    </button>
  )
}
