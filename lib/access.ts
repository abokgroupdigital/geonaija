/** Rules for changing a user's role. Pure, so they are unit-tested (tests/access.test.ts). */
export const ROLES = ["STUDENT", "TEACHER", "RESEARCHER", "INSTITUTION", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  STUDENT: "Student", TEACHER: "Teacher", RESEARCHER: "Researcher", INSTITUTION: "Institution", ADMIN: "Admin (full dashboard access)",
};

export interface RoleChange { actorId: string; targetId: string; targetRole: Role; newRole: Role; adminCount: number }

/** Returns why the change is not allowed, or null. Nobody can lock the site out of its own dashboard. */
export function roleChangeError(c: RoleChange): string | null {
  if (!(ROLES as readonly string[]).includes(c.newRole)) return "Unknown role.";
  if (c.targetRole === c.newRole) return "That is already their role.";
  if (c.actorId === c.targetId && c.targetRole === "ADMIN") return "You cannot remove your own admin access. Ask another admin.";
  if (c.targetRole === "ADMIN" && c.newRole !== "ADMIN" && c.adminCount <= 1) return "There must always be at least one admin.";
  return null;
}
