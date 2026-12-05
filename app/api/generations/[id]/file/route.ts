import { and, eq } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"
import { visibleTo } from "@/lib/generations"
import { extensionFor, signUrl } from "@/lib/storage"
import { getViewer } from "@/lib/viewer"

/** How long a signed bucket link works, in seconds. */
const LINK_TTL = 60 * 60

/**
 * The permanent address of a generation's file. The bucket is private, so
 * this checks the caller's organization owns it and redirects to a fresh
 * signed link; the link expires, this address does not. `?download` saves the
 * file instead of showing it.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/generations/[id]/file">
) {
  const { viewer, denied } = await getViewer()
  if (denied) return denied

  const { id } = await params
  const [generation] = await getDb()
    .select({
      storageKey: schema.generations.storageKey,
      contentType: schema.generations.contentType,
    })
    .from(schema.generations)
    .where(and(eq(schema.generations.id, id), visibleTo(viewer)))
    // An id that is not a uuid matches nothing.
    .catch(() => [])

  if (!generation?.storageKey) {
    return new Response("Not found.", { status: 404 })
  }

  const download = new URL(request.url).searchParams.has("download")
  const url = await signUrl(generation.storageKey, {
    expiresIn: LINK_TTL,
    downloadAs: download
      ? `openstudio-${id}.${extensionFor(generation.contentType ?? "video/mp4")}`
      : undefined,
  })

  return new Response(null, {
    status: 307,
    headers: {
      Location: url,
      // Seeking re-requests this address; reuse the link while it is valid.
      "Cache-Control": `private, max-age=${LINK_TTL - 10 * 60}`,
    },
  })
}
