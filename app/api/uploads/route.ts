import { putObject, uploadKey } from "@/lib/storage"
import { getViewer } from "@/lib/viewer"

/** Every video model accepts these; the strictest takes nothing else. */
const TYPES = ["image/jpeg", "image/png"]
const MAX_BYTES = 10 * 1024 * 1024

/**
 * Stores an image the organization wants to use as a start frame, end frame
 * or reference, and returns the bucket key to pass along with a generation.
 */
export async function POST(request: Request) {
  const { viewer, denied } = await getViewer()
  if (denied) return denied

  const form = await request.formData().catch(() => null)
  const file = form?.get("file")

  if (!(file instanceof File) || !TYPES.includes(file.type)) {
    return Response.json({ error: "Upload a JPEG or PNG image." }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return Response.json(
      { error: "Images can be up to 10 MB." },
      { status: 413 }
    )
  }

  const key = uploadKey(viewer.orgId, file.type)
  try {
    await putObject(key, new Uint8Array(await file.arrayBuffer()), file.type)
  } catch (error) {
    console.error("Failed to store upload", error)
    return Response.json({ error: "Could not store the image." }, { status: 502 })
  }

  return Response.json({ key })
}
