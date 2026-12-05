import { ImageRail } from "@/components/studio/image-rail"
import { StudioShell } from "@/components/studio/panel"

export default function ImageLayout({ children }: LayoutProps<"/image">) {
  return <StudioShell rail={<ImageRail />}>{children}</StudioShell>
}
