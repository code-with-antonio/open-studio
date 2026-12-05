"use client"

import { SparklesIcon } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { Toggle } from "@/components/ui/toggle"
import { cn } from "@/lib/utils"

export const promptToggleClass =
  "rounded-md bg-secondary text-xs font-semibold text-foreground aria-pressed:bg-secondary"

/** The prompt field on a rail, with its toggles along the bottom edge. */
export function PromptBox({
  id,
  label = "Prompt",
  value,
  onChange,
  placeholder,
  maxLength,
  children,
  className,
}: {
  id: string
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  maxLength?: number
  /** Toggles shown under the text. */
  children?: React.ReactNode
  className?: string
}) {
  return (
    <InputGroup className={cn("min-h-44 shrink-0 rounded-xl", className)}>
      <InputGroupAddon
        align="block-start"
        className="justify-between px-3 pt-3"
      >
        <Label htmlFor={id} className="text-xs/4 text-muted-foreground">
          {label}
        </Label>
        {maxLength && (
          <span className="text-[11px]/4 text-faint tabular-nums">
            {value.length.toLocaleString("en-US")} /{" "}
            {maxLength.toLocaleString("en-US")}
          </span>
        )}
      </InputGroupAddon>
      <InputGroupTextarea
        id={id}
        value={value}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="px-3 py-1.5 text-sm/5.25 placeholder:text-faint md:text-sm/5.25"
      />
      {children && (
        <InputGroupAddon align="block-end" className="gap-1.5 px-3 pb-3">
          {children}
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}

/** Rewrites the prompt with a language model before it is generated. */
export function EnhanceToggle({
  pressed,
  onPressedChange,
}: {
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
}) {
  return (
    <Toggle
      size="sm"
      pressed={pressed}
      onPressedChange={onPressedChange}
      aria-label="Enhance prompt"
      className={cn(promptToggleClass, !pressed && "text-muted-foreground")}
    >
      <SparklesIcon className={cn(pressed && "fill-primary text-primary")} />
      {pressed ? "Enhance on" : "Enhance off"}
    </Toggle>
  )
}

/** The picked preset or style at the top of a rail, with a link to change it. */
export function RailHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex h-9 shrink-0 items-center border-b text-sm font-semibold">
      {children}
    </h2>
  )
}
