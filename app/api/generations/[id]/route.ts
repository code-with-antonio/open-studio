import { and, eq, ne } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"
import { removableBy } from "@/lib/generations"
import { deleteObject } from "@/lib/storage"
import { getViewer } from "@/lib/viewer"

/**
 * Removes a finished or failed generation and its stored file. Members remove
 * their own, admins anyone's. One that is still running cannot be removed:
 * its row is what a failure refunds against.
 */
export async function DELETE(
  _request: Request,
  { params }: RouteContext<"/api/generations/[id]">
) {
  const { viewer, denied } = await getViewer()
  if (denied) return denied

  const { id } = await params
  const [removed] = await getDb()
    .delete(schema.generations)
    .where(
      and(
        eq(schema.generations.id, id),
        ne(schema.generations.status, "pending"),
        removableBy(viewer)
      )
    )
    .returning({ storageKey: schema.generations.storageKey })
    // An id that is not a uuid matches nothing.
    .catch(() => [])

  if (removed?.storageKey) {
    await deleteObject(removed.storageKey).catch((error) =>
      console.error("Failed to delete stored file", removed.storageKey, error)
    )
  }

  return new Response(null, { status: 204 })
}
