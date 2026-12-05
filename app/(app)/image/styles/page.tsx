import type { Metadata } from "next"

import { PresetPicker } from "@/components/studio/preset-picker"

export const metadata: Metadata = { title: "Choose a style" }

export default function ImageStylesPage() {
  return <PresetPicker kind="image" />
}
