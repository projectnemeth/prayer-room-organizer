export type InvitationCaller = {
  role: string;
  status: string;
};

export type ReactivationTarget = {
  role: string;
};

function isActiveStaff(caller: InvitationCaller | null): caller is InvitationCaller {
  if (!caller || caller.status !== "active") return false;
  return caller.role === "coordinator" || caller.role === "admin";
}

/** Active coordinators and administrators may issue volunteer invitations. */
export function canSendVolunteerInvitation(caller: InvitationCaller | null): boolean {
  return isActiveStaff(caller);
}

/**
 * Decides whether approving an interest may restore an existing, non-active
 * profile. The function runs with the service-role key, so it bypasses the
 * guard_profile_write trigger; this check keeps the same privilege boundary.
 *
 * - prospect or volunteer: any active coordinator or administrator
 * - coordinator: only an active administrator
 * - admin: never through this function (restore from account settings)
 * - any other role: never
 */
export function canReactivateProfile(
  caller: InvitationCaller | null,
  target: ReactivationTarget | null,
): boolean {
  if (!isActiveStaff(caller) || !target) return false;
  switch (target.role) {
    case "prospect":
    case "volunteer":
      return true;
    case "coordinator":
      return caller.role === "admin";
    default:
      return false;
  }
}
