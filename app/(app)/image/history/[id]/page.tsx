import { Suspense } from "react"
import type { Metadata } from "next"

import { GenerationDetail } from "@/components/studio/detail"

export const metadata: Metadata = { title: "Image" }

type Params = PageProps<"/image/history/[id]">["params"]

async function Detail({ params }: { params: Params }) {
  const { id } = await params
  return <GenerationDetail kind="image" id={id} />
}

/**
 * The id is only known at request time, so it is read inside Suspense and
 * the history feed around it stays static.
 */
export default function ImageDetailPage({
  params,
}: PageProps<"/image/history/[id]">) {
  return (
    <Suspense fallback={null}>
      <Detail params={params} />
    </Suspense>
  )
}
