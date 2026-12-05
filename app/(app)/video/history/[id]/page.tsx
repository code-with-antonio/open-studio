import { Suspense } from "react"
import type { Metadata } from "next"

import { GenerationDetail } from "@/components/studio/detail"

export const metadata: Metadata = { title: "Video" }

type Params = PageProps<"/video/history/[id]">["params"]

async function Detail({ params }: { params: Params }) {
  const { id } = await params
  return <GenerationDetail kind="video" id={id} />
}

/**
 * The id is only known at request time, so it is read inside Suspense and
 * the history feed around it stays static.
 */
export default function VideoDetailPage({
  params,
}: PageProps<"/video/history/[id]">) {
  return (
    <Suspense fallback={null}>
      <Detail params={params} />
    </Suspense>
  )
}
