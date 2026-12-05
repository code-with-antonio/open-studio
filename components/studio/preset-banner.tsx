import Image from "next/image"
import Link from "next/link"
import { PencilIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import type { Preset } from "@/lib/presets"
import { cn } from "@/lib/utils"

/** The chosen preset at the top of a rail, with a link to pick another. */
export function PresetBanner({
  preset,
  caption,
  href,
}: {
  preset: Preset
  caption: string
  href: string
}) {
  return (
    <div className="relative flex h-29.5 shrink-0 flex-col justify-end overflow-clip rounded-xl border border-white/8 px-3.5 py-3">
      <Image
        src={preset.image}
        alt=""
        fill
        sizes="320px"
        className="object-cover"
      />
      {/* Keeps the name readable over any artwork. */}
      <div className="absolute inset-0 bg-linear-to-r from-background/85 via-background/35 to-transparent" />
      <p className="relative font-heading text-lg/5.5 font-bold tracking-[-0.01em] text-primary uppercase">
        {preset.name}
      </p>
      <p className="relative text-xs/4.5 text-soft">{caption}</p>
      <Link
        href={href}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "absolute top-2.5 right-2.5 h-6.5 gap-1.5 rounded-md border-input bg-background/70 text-xs font-semibold"
        )}
      >
        <PencilIcon data-icon="inline-start" />
        Change
      </Link>
    </div>
  )
}
