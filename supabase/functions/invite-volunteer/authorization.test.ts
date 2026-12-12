import { describe, expect, it } from "vitest";
import { canReactivateProfile, canSendVolunteerInvitation } from "./authorization";

describe("volunteer invitation authorization", () => {
  it("allows active coordinators and administrators", () => {
    expect(canSendVolunteerInvitation({ role: "coordinator", status: "active" })).toBe(true);
    expect(canSendVolunteerInvitation({ role: "admin", status: "active" })).toBe(true);
  });

  it("rejects inactive accounts and non-staff roles", () => {
    expect(canSendVolunteerInvitation({ role: "admin", status: "suspended" })).toBe(false);
    expect(canSendVolunteerInvitation({ role: "volunteer", status: "active" })).toBe(false);
    expect(canSendVolunteerInvitation(null)).toBe(false);
  });
});

describe("profile reactivation authorization", () => {
  const callerRoles = ["prospect", "volunteer", "coordinator", "admin", "unknown"] as const;
  const callerStatuses = ["active", "suspended", "inactive", "pending"] as const;
  const targetRoles = ["prospect", "volunteer", "coordinator", "admin", "unknown"] as const;

  function expected(callerRole: string, callerStatus: string, targetRole: string): boolean {
    const activeStaff = callerStatus === "active" && (callerRole === "coordinator" || callerRole === "admin");
    if (!activeStaff) return false;
    if (targetRole === "prospect" || targetRole === "volunteer") return true;
    if (targetRole === "coordinator") return callerRole === "admin";
    return false;
  }

  for (const callerRole of callerRoles) {
    for (const callerStatus of callerStatuses) {
      for (const targetRole of targetRoles) {
        const allowed = expected(callerRole, callerStatus, targetRole);
        it(`${allowed ? "allows" : "refuses"} ${callerStatus} ${callerRole} → ${targetRole}`, () => {
          expect(
            canReactivateProfile({ role: callerRole, status: callerStatus }, { role: targetRole }),
          ).toBe(allowed);
        });
      }
    }
  }

  it("states the policy explicitly for active staff", () => {
    const coordinator = { role: "coordinator", status: "active" };
    const admin = { role: "admin", status: "active" };
    expect(canReactivateProfile(coordinator, { role: "prospect" })).toBe(true);
    expect(canReactivateProfile(coordinator, { role: "volunteer" })).toBe(true);
    expect(canReactivateProfile(coordinator, { role: "coordinator" })).toBe(false);
    expect(canReactivateProfile(coordinator, { role: "admin" })).toBe(false);
    expect(canReactivateProfile(admin, { role: "prospect" })).toBe(true);
    expect(canReactivateProfile(admin, { role: "volunteer" })).toBe(true);
    expect(canReactivateProfile(admin, { role: "coordinator" })).toBe(true);
    expect(canReactivateProfile(admin, { role: "admin" })).toBe(false);
  });

  it("refuses a missing caller or target", () => {
    expect(canReactivateProfile(null, { role: "volunteer" })).toBe(false);
    expect(canReactivateProfile({ role: "admin", status: "active" }, null)).toBe(false);
  });
});
