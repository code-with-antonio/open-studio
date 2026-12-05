import { BookOpenIcon, FolderIcon } from "lucide-react"

import { NavLink } from "@/components/nav-link"
import { buttonVariants } from "@/components/ui/button"
import type { GenerationKind } from "@/lib/generation"
import { cn } from "@/lib/utils"

/** The creation rail beside the main panel on every studio screen. */
export function Rail({ className, ...props }: React.ComponentProps<"aside">) {
  return (
    <aside
      className={cn(
        "flex w-80 shrink-0 flex-col gap-2.5 overflow-y-auto pb-1",
        className
      )}
      {...props}
    />
  )
}

/** A studio screen: the rail on the left, the main panel filling the rest. */
export function StudioShell({
  rail,
  children,
}: {
  rail: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-0 flex-1 gap-3 px-4 pt-1 pb-4">
      {rail}
      <section className="flex min-w-0 flex-1 flex-col overflow-clip rounded-[16px] border bg-panel">
        {children}
      </section>
    </div>
  )
}

/** The toolbar row at the top of the main panel. */
export function PanelHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex h-14 shrink-0 items-center justify-between gap-4 px-4",
        className
      )}
      {...props}
    />
  )
}

const panelTabClass = cn(
  buttonVariants({ variant: "ghost" }),
  "gap-2 rounded-md px-3 text-[13px] text-muted-foreground data-active:bg-secondary data-active:font-semibold data-active:text-foreground"
)

/** Switches the main panel between the history feed and the intro. */
export function PanelTabs({ kind }: { kind: GenerationKind }) {
  return (
    <nav aria-label="Views" className="flex gap-1">
      <NavLink href={`/${kind}/history`} className={panelTabClass}>
        <FolderIcon data-icon="inline-start" />
        History
      </NavLink>
      <NavLink href={`/${kind}`} exact className={panelTabClass}>
        <BookOpenIcon data-icon="inline-start" />
        How it works
      </NavLink>
    </nav>
  )
}

/** One illustrated step on a "How it works" screen. */
export function Step({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <li className="flex flex-col gap-4">
      {children}
      <div className="flex flex-col gap-2">
        <h2 className="font-heading text-base/5 font-bold uppercase">{title}</h2>
        <p className="text-[13px]/4.75 text-muted-foreground">{description}</p>
      </div>
    </li>
  )
}

/** The heading block and step grid shared by the "How it works" screens. */
export function HowItWorks({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-1 flex-col gap-9 overflow-y-auto px-12 pt-18 pb-12">
      <div className="flex flex-col gap-2.5">
        <h1 className="font-heading text-[40px]/11 font-bold tracking-[-0.02em] uppercase">
          {title}
        </h1>
        <p className="max-w-2xl text-sm/5 text-muted-foreground">{description}</p>
      </div>
      <ol className="grid gap-6 lg:grid-cols-3">{children}</ol>
    </div>
  )
}
