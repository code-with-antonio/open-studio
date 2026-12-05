import { auth } from "@clerk/nextjs/server"

import type { Viewer } from "@/lib/generations"

/**
 * The signed-in member making this request, or the response to send instead.
 * Everything in the studio belongs to an organization, so a session without
 * an active one cannot read or create anything.
 */
export async function getViewer(): Promise<
  { viewer: Viewer; denied?: undefined } | { viewer?: undefined; denied: Response }
> {
  const { isAuthenticated, userId, orgId, has } = await auth()

  if (!isAuthenticated) {
    return { denied: Response.json({ error: "Sign in first." }, { status: 401 }) }
  }
  if (!orgId) {
    return {
      denied: Response.json(
        { error: "Choose an organization first." },
        { status: 403 }
      ),
    }
  }

  return { viewer: { userId, orgId, isAdmin: has({ role: "org:admin" }) } }
}
