import { getPreviewSession, isPreviewAuthEnabled } from "@/lib/admin-session";
import { HttpError, requireCaller } from "@/lib/server/caller";
import type { TeamRole } from "@/lib/team";

/**
 * Team member check that also accepts the local-preview login (only when
 * Firebase isn't configured, i.e. never on staging or production).
 */
export async function requireStaff(request: Request, roles: TeamRole[]): Promise<void> {
  if (isPreviewAuthEnabled) {
    if (!(await getPreviewSession())) throw new HttpError(401, "Please sign in again.");
    return;
  }
  await requireCaller(request, { roles });
}
