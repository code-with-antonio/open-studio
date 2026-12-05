import { canUseInput } from "@/lib/generations"
import { signUrl } from "@/lib/storage"
import { getViewer } from "@/lib/viewer"

const LINK_TTL = 60 * 60

/** Shows an input image, by bucket key, to a member of the organization. */
export async function GET(request: Request) {
  const { viewer, denied } = await getViewer()
  if (denied) return denied

  const key = new URL(request.url).searchParams.get("key")
  if (!key || !(await canUseInput(viewer, key))) {
    return new Response("Not found.", { status: 404 })
  }

  return new Response(null, {
    status: 307,
    headers: {
      Location: await signUrl(key, { expiresIn: LINK_TTL }),
      "Cache-Control": `private, max-age=${LINK_TTL - 10 * 60}`,
    },
  })
}
