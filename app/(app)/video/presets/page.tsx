import type { Metadata } from "next"

import { PresetPicker } from "@/components/studio/preset-picker"

export const metadata: Metadata = { title: "Choose a preset" }

export default function VideoPresetsPage() {
  return <PresetPicker kind="video" />
}
