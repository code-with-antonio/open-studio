import { AudioRail } from "@/components/studio/audio-rail"
import { StudioShell } from "@/components/studio/panel"

export default function AudioLayout({ children }: LayoutProps<"/audio">) {
  return <StudioShell rail={<AudioRail />}>{children}</StudioShell>
}
