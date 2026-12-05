import type { Metadata } from "next"

import { History } from "@/components/studio/history"

export const metadata: Metadata = { title: "Audio history" }

/**
 * The history feed. It stays mounted while a generation's detail view, the
 * nested `[id]` route, opens over it as `children`.
 */
export default function AudioHistoryLayout({
  children,
}: LayoutProps<"/audio/history">) {
  return <History kind="audio">{children}</History>
}
