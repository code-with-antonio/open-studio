import { VideoRail } from "@/components/studio/video-rail"
import { StudioShell } from "@/components/studio/panel"

export default function VideoLayout({ children }: LayoutProps<"/video">) {
  return <StudioShell rail={<VideoRail />}>{children}</StudioShell>
}
